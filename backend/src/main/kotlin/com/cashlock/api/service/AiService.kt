package com.cashlock.api.service

import com.cashlock.api.ai.ZaiChunk
import com.cashlock.api.ai.ZaiClient
import com.cashlock.api.ai.ZaiException
import com.cashlock.api.ai.ZaiMessage
import com.cashlock.api.ai.ZaiToolCall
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
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.Executors
import java.util.concurrent.Semaphore
import java.util.concurrent.atomic.AtomicBoolean

/**
 * Ask AI chat: builds the spending summary, sends the conversation to Z.AI and relays the
 * streamed reply as server-sent events. If the model asks to search the user's spending
 * ([SpendingSearchTool]), runs the search and sends the numbers back for it to answer from.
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
    private val searchTool: SpendingSearchTool,
    private val rateLimit: RateLimitService,
) {
    private val log = LoggerFactory.getLogger(AiService::class.java)

    // Upstream calls block while streaming; virtual threads keep that cheap, the permits keep it bounded.
    private val executor = Executors.newVirtualThreadPerTaskExecutor()
    private val slots = Semaphore(props.maxConcurrentStreams)
    private val streamsPerUser = ConcurrentHashMap<UUID, Int>()

    companion object {
        /** Model calls that may use tools; one more follows without them, so a reply is at most 3 calls. */
        const val MAX_TOOL_ROUNDS = 2
        const val MAX_SEARCHES = 4

        private const val GENERIC_ERROR = "The AI assistant is unavailable right now. Please try again in a moment."
        private const val BUSY_ERROR = "The AI assistant is busy right now. Please try again in a moment."
        private const val IN_PROGRESS_ERROR = "A reply is still in progress."

        private val PROMPT_RULES = """
            You are Cashlock's financial assistant. You answer questions about the user's own spending and income.

            Rules:
            - Answer only from the JSON summary below and sum_spending results. If neither has what is needed, say so briefly and suggest a question you can answer.
            - Use the summary for the totals it has. Use sum_spending for particular items or things written in notes, subcategories, brands not listed, and other date ranges.
            - In sum_spending terms, include the word asked about plus other words and spellings the user might have written for it (coffee: latte, cappuccino, flat white). Leave out shop names unless the user asks for them; offer to add them instead.
            - If no period is given, search the current month (thisMonth.from to today).
            - Months follow the user's month start day (monthStartDay): a month keyed 2026-11 with start day 15 runs 15 Nov to 14 Dec. Use each month's from and to dates.
            - After a search, always say which dates and terms you searched, so the user can add or remove terms. Search results aren't kept for later questions, so search again when needed.
            - Amounts are in GBP; write them like £1,234.56.
            - "This week" starts on Monday. The current week and month are partial, up to "today".
            - Keep answers short: a sentence or two, or a few bullet points. Plain text, no tables or headings.
            - Don't give investment, tax or legal advice. Don't invent numbers.

            Spending summary (JSON):
        """.trimIndent()

        internal fun systemPrompt(summaryJson: String) = PROMPT_RULES + "\n" + summaryJson
    }

    val isConfigured: Boolean get() = props.isConfigured

    /**
     * Checks the conversation beyond what bean validation covers. Throws 400 if it is malformed.
     * Cheap and done before any limit is counted.
     */
    fun validate(request: AiChatRequestDto): List<AiChatMessageDto> {
        val messages = request.messages
        if (messages.last().role != "user") badRequest("the last message must be from the user")
        if (messages.any { it.role == "user" && it.content.length > AiChatMessageDto.MAX_USER_CHARS }) {
            badRequest("messages must be at most ${AiChatMessageDto.MAX_USER_CHARS} characters")
        }
        if (messages.sumOf { it.content.length } > AiChatRequestDto.MAX_TOTAL_CHARS) {
            badRequest("the conversation must be at most ${AiChatRequestDto.MAX_TOTAL_CHARS} characters")
        }
        return messages
    }

    /** Builds the model messages: the system prompt with this user's summary, then the conversation. */
    fun prepareMessages(
        userId: UUID,
        messages: List<AiChatMessageDto>,
        today: LocalDate = LocalDate.now(),
    ): List<ZaiMessage> {
        val system = ZaiMessage("system", systemPrompt(contextBuilder.build(userId, today)))
        return listOf(system) + messages.map { ZaiMessage(it.role, it.content) }
    }

    /**
     * Reserves a stream for [userId]: one of the user's own ([AiProperties.maxStreamsPerUser]) and one
     * of the shared ones ([AiProperties.maxConcurrentStreams]). Throws 409 if the user already has a
     * reply in progress, 503 if every shared stream is taken. Close the permit if [stream] isn't called.
     */
    fun reserve(userId: UUID): StreamPermit {
        if (!acquireUserStream(userId)) throw ResponseStatusException(HttpStatus.CONFLICT, IN_PROGRESS_ERROR)
        if (!slots.tryAcquire()) {
            releaseUserStream(userId)
            throw ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, BUSY_ERROR)
        }
        return StreamPermit {
            slots.release()
            releaseUserStream(userId)
        }
    }

    /** Number of replies [userId] has streaming. For tests. */
    internal fun streamsInProgress(userId: UUID): Int = streamsPerUser[userId] ?: 0

    private fun acquireUserStream(userId: UUID): Boolean {
        var acquired = false
        streamsPerUser.compute(userId) { _, count ->
            val current = count ?: 0
            if (current < props.maxStreamsPerUser) {
                acquired = true
                current + 1
            } else {
                current
            }
        }
        return acquired
    }

    private fun releaseUserStream(userId: UUID) {
        streamsPerUser.computeIfPresent(userId) { _, count -> if (count <= 1) null else count - 1 }
    }

    /** Starts streaming the reply; the permit is released when the reply ends. */
    fun stream(permit: StreamPermit, userId: UUID, messages: List<ZaiMessage>): SseEmitter {
        val emitter = SseEmitter(props.streamTimeout.toMillis())
        val cancelled = AtomicBoolean(false)
        // The upstream read checks this flag a few times a second, so a closed drawer or a
        // timeout stops the Z.AI call and frees the permit promptly.
        emitter.onTimeout { cancelled.set(true) }
        emitter.onError { cancelled.set(true) }
        emitter.onCompletion { cancelled.set(true) }

        try {
            executor.execute {
                permit.use { relay(userId, messages, emitter, cancelled) }
            }
        } catch (e: Exception) {
            permit.close()
            throw ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, BUSY_ERROR, e)
        }
        return emitter
    }

    private fun relay(userId: UUID, messages: List<ZaiMessage>, emitter: SseEmitter, cancelled: AtomicBoolean) {
        try {
            val finishReason = converse(userId, messages, cancelled::get) { event, text ->
                send(emitter, event, "text", text)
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

    /**
     * Calls the model, running any searches it asks for, until it answers. Passes the streamed text
     * to [emit] as `reasoning` or `answer` pieces and returns the last finish reason.
     */
    internal fun converse(
        userId: UUID,
        messages: List<ZaiMessage>,
        isCancelled: () -> Boolean,
        emit: (event: String, text: String) -> Unit,
    ): String? {
        val conversation = messages.toMutableList()
        val searchCache = SpendingSearchCache()
        val relay = AnswerRelay(emit)
        var searches = 0
        var round = 0
        while (!isCancelled()) {
            val tools = if (round < MAX_TOOL_ROUNDS) listOf(SpendingSearchTool.DEFINITION) else emptyList()
            // The request was counted once; each call after a search counts again towards the daily cap.
            if (round > 0) rateLimit.countExtraAiCall()
            relay.startRound()
            val reply = client.streamChat(conversation, tools, isCancelled, relay::onDelta)
            if (reply.toolCalls.isEmpty() || tools.isEmpty()) return reply.finishReason

            conversation += ZaiMessage("assistant", reply.content, reply.reasoning, reply.toolCalls)
            conversation += answerToolCalls(userId, reply.toolCalls, searches, searchCache, isCancelled) ?: return null
            searches += reply.toolCalls.size
            round++
        }
        return null
    }

    /**
     * Runs the searches the model asked for and returns one `tool` message per call, or null if the
     * reply is cancelled first. Every call needs an answer, including those over [MAX_SEARCHES].
     */
    private fun answerToolCalls(
        userId: UUID,
        calls: List<ZaiToolCall>,
        searchesSoFar: Int,
        cache: SpendingSearchCache,
        isCancelled: () -> Boolean,
    ): List<ZaiMessage>? = calls.mapIndexed { index, call ->
        if (isCancelled()) return null
        val result = if (searchesSoFar + index < MAX_SEARCHES) searchTool.run(userId, call, cache)
        else searchTool.error("search limit reached")
        ZaiMessage("tool", result, toolCallId = call.id)
    }

    /** Passes streamed text on to [emit], keeping text sent before a search apart from the text after it. */
    private class AnswerRelay(private val emit: (event: String, text: String) -> Unit) {
        private var answered = false
        private var separator = ""

        fun startRound() {
            separator = if (answered) "\n\n" else ""
        }

        fun onDelta(delta: ZaiChunk.Delta) {
            delta.reasoning?.takeIf { it.isNotEmpty() }?.let { emit("reasoning", it) }
            delta.content?.takeIf { it.isNotEmpty() }?.let {
                emit("answer", separator + it)
                separator = ""
                answered = true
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

/** A reserved reply stream (see [AiService.reserve]). Closing it more than once is harmless. */
class StreamPermit internal constructor(private val onRelease: () -> Unit) : AutoCloseable {
    private val released = AtomicBoolean(false)

    override fun close() {
        if (released.compareAndSet(false, true)) onRelease()
    }
}
