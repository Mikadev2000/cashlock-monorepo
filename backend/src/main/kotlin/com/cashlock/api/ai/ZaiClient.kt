package com.cashlock.api.ai

import com.cashlock.api.config.AiProperties
import org.slf4j.LoggerFactory
import org.springframework.stereotype.Component
import tools.jackson.databind.JsonNode
import tools.jackson.databind.json.JsonMapper
import java.net.URI
import java.net.http.HttpClient
import java.net.http.HttpRequest
import java.net.http.HttpResponse
import java.time.Duration
import java.util.concurrent.CompletionException
import java.util.concurrent.Flow
import java.util.concurrent.LinkedBlockingQueue
import java.util.concurrent.TimeUnit

/** One message sent to the model. */
data class ZaiMessage(
    val role: String,
    val content: String,
)

/** One parsed piece of the upstream stream. */
sealed interface ZaiChunk {
    data class Delta(val reasoning: String?, val content: String?, val finishReason: String?) : ZaiChunk
    data object Done : ZaiChunk
}

class ZaiException(message: String, val status: Int? = null) : RuntimeException(message)

/**
 * Minimal streaming client for Z.AI chat completions (OpenAI-compatible SSE).
 * Never logs message content: prompts carry the user's spending data.
 */
@Component
class ZaiClient(
    private val props: AiProperties,
    private val mapper: JsonMapper,
) {
    private val log = LoggerFactory.getLogger(ZaiClient::class.java)

    private val http: HttpClient = HttpClient.newBuilder()
        .connectTimeout(props.connectTimeout)
        .build()

    companion object {
        /** How often a blocked read wakes up to check for cancellation and the deadline. */
        private val POLL_INTERVAL: Duration = Duration.ofMillis(250)
        private const val MAX_ERROR_LINES = 20
    }

    /**
     * Streams a chat completion, calling [onDelta] for each piece of reasoning or answer text.
     * Blocks until the stream ends, [isCancelled] turns true, [AiProperties.streamTimeout] passes
     * or an error is thrown. Returns the upstream finish reason (`stop`, `length`, `sensitive`, …).
     *
     * `HttpRequest.timeout` only covers the response headers, so the body is pushed into a queue
     * and read with a deadline: a stalled upstream can't hold the calling thread for ever.
     */
    fun streamChat(
        messages: List<ZaiMessage>,
        isCancelled: () -> Boolean = { false },
        onDelta: (ZaiChunk.Delta) -> Unit,
    ): String? {
        val request = HttpRequest.newBuilder(URI.create(props.baseUrl.trimEnd('/') + "/chat/completions"))
            .timeout(props.streamTimeout)
            .header("Content-Type", "application/json")
            .header("Accept", "text/event-stream")
            .header("Accept-Language", "en-US,en")
            .header("Authorization", "Bearer ${props.apiKey}")
            .POST(HttpRequest.BodyPublishers.ofString(buildRequestBody(messages)))
            .build()

        log.debug(
            "Z.AI request: model={} reasoning_effort={} messages={}",
            props.model, props.reasoningEffort, messages.size,
        )

        val upstream = LineQueue()
        val future = http.sendAsync(request) { info ->
            upstream.status(info.statusCode())
            HttpResponse.BodySubscribers.fromLineSubscriber(upstream)
        }
        future.whenComplete { _, error -> if (error != null) upstream.fail(error) }

        val deadline = System.nanoTime() + props.streamTimeout.toNanos()
        try {
            val status = (upstream.next(deadline, isCancelled) ?: return null) as? Item.Status
                ?: throw ZaiException("Upstream sent no status")
            if (status.code != 200) {
                val code = errorCode(upstream.errorBody(deadline, isCancelled))
                log.warn("Z.AI chat request failed: HTTP {} code={}", status.code, code)
                throw ZaiException("Upstream returned HTTP ${status.code} ($code)", status.code)
            }
            return readStream(upstream, deadline, isCancelled, onDelta)
        } finally {
            // Stops the upstream body (no-op once it has ended) so Z.AI stops generating.
            upstream.cancel()
            future.cancel(true)
        }
    }

    private fun readStream(
        upstream: LineQueue,
        deadline: Long,
        isCancelled: () -> Boolean,
        onDelta: (ZaiChunk.Delta) -> Unit,
    ): String? {
        var finishReason: String? = null
        while (true) {
            val line = upstream.next(deadline, isCancelled) ?: return finishReason
            if (line !is Item.Line) return finishReason // Item.End
            when (val chunk = parseLine(line.text)) {
                null -> continue
                ZaiChunk.Done -> return finishReason
                is ZaiChunk.Delta -> {
                    chunk.finishReason?.let { finishReason = it }
                    if (!chunk.reasoning.isNullOrEmpty() || !chunk.content.isNullOrEmpty()) onDelta(chunk)
                }
            }
        }
    }

    internal fun buildRequestBody(messages: List<ZaiMessage>): String {
        val root = mapper.createObjectNode()
        root.put("model", props.model)
        root.put("stream", true)
        // Only matters once tools are added; recommended alongside stream for GLM-5.x.
        root.put("tool_stream", true)
        root.put("temperature", props.temperature)
        root.put("top_p", props.topP)
        root.put("max_tokens", props.maxTokens)
        root.put("reasoning_effort", props.reasoningEffort)
        root.putObject("thinking").apply {
            put("type", "enabled")
            // Earlier turns' reasoning isn't sent back: the browser could forge it, and it costs tokens.
            put("clear_thinking", true)
        }
        val array = root.putArray("messages")
        messages.forEach { m ->
            array.addObject().apply {
                put("role", m.role)
                put("content", m.content)
            }
        }
        return mapper.writeValueAsString(root)
    }

    /** Parses one SSE line. Returns null for blank lines, comments and chunks with no choices. */
    internal fun parseLine(line: String): ZaiChunk? {
        if (!line.startsWith("data:")) return null
        val payload = line.removePrefix("data:").trim()
        if (payload.isEmpty()) return null
        if (payload == "[DONE]") return ZaiChunk.Done

        val node: JsonNode = mapper.readTree(payload)
        node.get("error")?.let { error ->
            val code = error.textOrNull("code") ?: "unknown"
            // Only the code: the provider's message can quote the request.
            log.warn("Z.AI stream returned an error: code={}", code)
            throw ZaiException("Upstream stream error ($code)")
        }

        val choice = node.get("choices")?.get(0) ?: return null
        val delta = choice.get("delta")
        return ZaiChunk.Delta(
            reasoning = delta?.textOrNull("reasoning_content"),
            content = delta?.textOrNull("content"),
            finishReason = choice.textOrNull("finish_reason"),
        )
    }

    /** Pulls `error.code` out of an error body, or `unknown`. The message is never read: it can quote the request. */
    internal fun errorCode(body: String): String =
        runCatching { mapper.readTree(body).get("error")?.textOrNull("code") }.getOrNull() ?: "unknown"

    private fun JsonNode.textOrNull(field: String): String? =
        get(field)?.takeUnless { it.isNull }?.asString()

    private sealed interface Item {
        data class Status(val code: Int) : Item
        data class Line(val text: String) : Item
        data object End : Item
        data class Failed(val error: Throwable) : Item
    }

    /** Receives the upstream body on the HTTP client's threads and hands it over line by line. */
    private class LineQueue : Flow.Subscriber<String> {
        private val items = LinkedBlockingQueue<Item>()

        @Volatile private var subscription: Flow.Subscription? = null
        @Volatile private var cancelled = false

        fun status(code: Int) = items.put(Item.Status(code))
        fun fail(error: Throwable) = items.put(Item.Failed(error))

        fun cancel() {
            cancelled = true
            subscription?.cancel()
        }

        override fun onSubscribe(s: Flow.Subscription) {
            subscription = s
            if (cancelled) s.cancel() else s.request(Long.MAX_VALUE)
        }

        override fun onNext(item: String) = items.put(Item.Line(item))
        override fun onError(throwable: Throwable) = items.put(Item.Failed(throwable))
        override fun onComplete() = items.put(Item.End)

        /**
         * Waits for the next item. Returns null if [isCancelled] turns true, throws on an upstream
         * failure or once [deadline] (a `System.nanoTime` value) has passed.
         */
        fun next(deadline: Long, isCancelled: () -> Boolean): Item? {
            while (true) {
                if (isCancelled()) return null
                val remaining = deadline - System.nanoTime()
                if (remaining <= 0) throw ZaiException("Upstream timed out")
                val item = items.poll(minOf(remaining, POLL_INTERVAL.toNanos()), TimeUnit.NANOSECONDS)
                    ?: continue
                if (item is Item.Failed) throw unwrap(item.error)
                return item
            }
        }

        /** Reads a short error body, giving up after a few lines. */
        fun errorBody(deadline: Long, isCancelled: () -> Boolean): String {
            val lines = mutableListOf<String>()
            while (lines.size < MAX_ERROR_LINES) {
                val item = runCatching { next(deadline, isCancelled) }.getOrNull()
                if (item !is Item.Line) break
                lines += item.text
            }
            return lines.joinToString(" ")
        }

        private fun unwrap(error: Throwable): Throwable =
            if (error is CompletionException && error.cause != null) error.cause!! else error
    }
}
