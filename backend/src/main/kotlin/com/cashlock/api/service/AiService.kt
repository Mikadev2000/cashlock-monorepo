package com.cashlock.api.service

import com.cashlock.api.ai.ZaiClient
import com.cashlock.api.ai.ZaiException
import com.cashlock.api.ai.ZaiMessage
import com.cashlock.api.config.AiProperties
import com.cashlock.api.model.ai.AiChatMessageDto
import com.cashlock.api.model.ai.AiChatRequestDto
import jakarta.annotation.PreDestroy
import org.slf4j.LoggerFactory
import org.springframework.http.HttpStatus
import org.springframework.http.MediaType
import org.springframework.stereotype.Service
import org.springframework.web.server.ResponseStatusException
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter
import java.io.IOException
import java.time.LocalDate
import java.util.UUID
import java.util.concurrent.Executors
import java.util.concurrent.Semaphore
import java.util.concurrent.atomic.AtomicBoolean

/**
 * Ask AI chat: builds the spending summary, sends the conversation to Z.AI and relays the
 * streamed reply as server-sent events.
 *
 * Events: `reasoning` and `answer` carry `{"text": "..."}` pieces, then one `done`
 * (`{"finishReason": "..."}`) or `error` (`{"message": "..."}`) ends the stream.
 * Neither the conversation nor the summary is logged.
 */
@Service
class AiService(
    private val props: AiProperties,
    private val client: ZaiClient,
    private val contextBuilder: AiContextBuilder,
) {
    private val log = LoggerFactory.getLogger(AiService::class.java)

    // Upstream calls block while streaming; virtual threads keep that cheap, the semaphore keeps it bounded.
    private val executor = Executors.newVirtualThreadPerTaskExecutor()
    private val slots = Semaphore(props.maxConcurrentStreams)

    companion object {
        /** Messages kept from the conversation, newest last. Older ones are dropped. */
        const val HISTORY_LIMIT = 10
        private const val GENERIC_ERROR = "The AI assistant is unavailable right now. Please try again in a moment."
        private const val BUSY_ERROR = "The AI assistant is busy right now. Please try again in a moment."

        private val PROMPT_RULES = """
            You are Cashlock's financial assistant. You answer questions about the user's own spending and income.

            Rules:
            - Answer only from the JSON summary below. If it doesn't contain what is needed (for example a date range, transaction or brand that isn't listed), say so briefly and suggest a question you can answer.
            - Amounts are in GBP; write them like £1,234.56.
            - "This week" starts on Monday. The current week and month are partial, up to "today".
            - Keep answers short: a sentence or two, or a few bullet points. Plain text, no tables or headings.
            - Don't give investment, tax or legal advice. Don't invent numbers.

            Spending summary (JSON):
        """.trimIndent()

        internal fun systemPrompt(summaryJson: String) = PROMPT_RULES + "\n" + summaryJson
    }

    val isConfigured: Boolean get() = props.isConfigured

    /** Checks the conversation and turns it into model messages. Throws 400 if it is malformed. */
    fun prepareMessages(userId: UUID, request: AiChatRequestDto, today: LocalDate = LocalDate.now()): List<ZaiMessage> {
        val messages = request.messages
        if (messages.last().role != "user") badRequest("the last message must be from the user")
        if (messages.any { it.role == "user" && it.content.length > AiChatMessageDto.MAX_USER_CHARS }) {
            badRequest("messages must be at most ${AiChatMessageDto.MAX_USER_CHARS} characters")
        }

        // Trim to the newest messages, starting on a user turn.
        val history = messages.takeLast(HISTORY_LIMIT).dropWhile { it.role != "user" }

        val system = ZaiMessage("system", systemPrompt(contextBuilder.build(userId, today)))
        return listOf(system) + history.map {
            ZaiMessage(it.role, it.content, if (it.role == "assistant") it.reasoning else null)
        }
    }

    /** Starts streaming the reply. Throws 503 if too many replies are already streaming. */
    fun stream(messages: List<ZaiMessage>): SseEmitter {
        if (!slots.tryAcquire()) throw ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, BUSY_ERROR)

        val emitter = SseEmitter(props.streamTimeout.toMillis())
        val cancelled = AtomicBoolean(false)
        emitter.onTimeout { cancelled.set(true) }
        emitter.onError { cancelled.set(true) }
        emitter.onCompletion { cancelled.set(true) }

        try {
            executor.execute {
                try {
                    relay(messages, emitter, cancelled)
                } finally {
                    slots.release()
                }
            }
        } catch (e: Exception) {
            slots.release()
            throw ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, BUSY_ERROR, e)
        }
        return emitter
    }

    private fun relay(messages: List<ZaiMessage>, emitter: SseEmitter, cancelled: AtomicBoolean) {
        try {
            val finishReason = client.streamChat(messages, isCancelled = cancelled::get) { delta ->
                delta.reasoning?.takeIf { it.isNotEmpty() }?.let { send(emitter, "reasoning", "text", it) }
                delta.content?.takeIf { it.isNotEmpty() }?.let { send(emitter, "answer", "text", it) }
            }
            if (cancelled.get()) return
            send(emitter, "done", "finishReason", finishReason ?: "stop")
            emitter.complete()
        } catch (_: ClientGoneException) {
            // The browser closed the stream (new chat, drawer closed); nothing to report.
        } catch (e: Exception) {
            if (cancelled.get()) return
            val busy = e is ZaiException && e.status == 429
            // ZaiException messages hold only status and error code. Other messages could quote
            // streamed model output, so only their type is logged.
            val detail = if (e is ZaiException) e.message else e.javaClass.simpleName
            if (busy) log.info("Ask AI reply refused by Z.AI: {}", detail)
            else log.warn("Ask AI reply failed: {}", detail)
            try {
                send(emitter, "error", "message", if (busy) BUSY_ERROR else GENERIC_ERROR)
                emitter.complete()
            } catch (_: ClientGoneException) {
                // Already gone.
            }
        }
    }

    private fun send(emitter: SseEmitter, event: String, key: String, value: String) {
        try {
            emitter.send(SseEmitter.event().name(event).data(mapOf(key to value), MediaType.APPLICATION_JSON))
        } catch (e: IOException) {
            throw ClientGoneException(e)
        } catch (e: IllegalStateException) {
            // Emitter already completed (timeout or disconnect).
            throw ClientGoneException(e)
        }
    }

    private class ClientGoneException(cause: Throwable) : RuntimeException(cause)

    private fun badRequest(reason: String): Nothing = throw ResponseStatusException(HttpStatus.BAD_REQUEST, reason)

    @PreDestroy
    fun shutdown() {
        executor.shutdownNow()
    }
}
