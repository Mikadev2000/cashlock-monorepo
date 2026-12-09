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
    /** Only for the assistant turn that called a tool, within the same reply. */
    val reasoning: String? = null,
    val toolCalls: List<ZaiToolCall> = emptyList(),
    /** On a `tool` message: the call it answers. */
    val toolCallId: String? = null,
)

/** A function the model may call. [parameters] is a JSON Schema object. */
data class ZaiTool(val name: String, val description: String, val parameters: Map<String, Any>)

/** A call the model made; [arguments] is the JSON text it wrote. */
data class ZaiToolCall(val id: String, val name: String, val arguments: String)

/** Part of a streamed call. [id] and [name] come first; [arguments] arrives in fragments. */
data class ZaiToolCallDelta(val index: Int, val id: String?, val name: String?, val arguments: String?)

/** Everything one completion produced. */
data class ZaiReply(
    val finishReason: String?,
    val content: String = "",
    val reasoning: String = "",
    val toolCalls: List<ZaiToolCall> = emptyList(),
)

/** One parsed piece of the upstream stream. */
sealed interface ZaiChunk {
    data class Delta(
        val reasoning: String?,
        val content: String?,
        val finishReason: String?,
        val toolCalls: List<ZaiToolCallDelta> = emptyList(),
    ) : ZaiChunk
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
     * or an error is thrown. Returns the whole reply, with the upstream finish reason (`stop`, `length`,
     * `sensitive`, …) and any calls to [tools].
     *
     * `HttpRequest.timeout` only covers the response headers, so the body is pushed into a queue
     * and read with a deadline: a stalled upstream can't hold the calling thread for ever.
     */
    fun streamChat(
        messages: List<ZaiMessage>,
        tools: List<ZaiTool> = emptyList(),
        isCancelled: () -> Boolean = { false },
        onDelta: (ZaiChunk.Delta) -> Unit,
    ): ZaiReply {
        val request = HttpRequest.newBuilder(URI.create(props.baseUrl.trimEnd('/') + "/chat/completions"))
            .timeout(props.streamTimeout)
            .header("Content-Type", "application/json")
            .header("Accept", "text/event-stream")
            .header("Accept-Language", "en-US,en")
            .header("Authorization", "Bearer ${props.apiKey}")
            .POST(HttpRequest.BodyPublishers.ofString(buildRequestBody(messages, tools)))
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
            val status = (upstream.next(deadline, isCancelled) ?: return ZaiReply(null)) as? Item.Status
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
    ): ZaiReply {
        val reply = ReplyBuilder()
        while (true) {
            // Null means cancelled; anything but a line is Item.End.
            val line = upstream.next(deadline, isCancelled) as? Item.Line ?: return reply.build()
            when (val chunk = parseLine(line.text)) {
                null -> continue
                ZaiChunk.Done -> return reply.build()
                is ZaiChunk.Delta -> {
                    reply.add(chunk)
                    if (!chunk.reasoning.isNullOrEmpty() || !chunk.content.isNullOrEmpty()) onDelta(chunk)
                }
            }
        }
    }

    /** Joins the streamed pieces; tool call fragments are matched up by their index. */
    private class ReplyBuilder {
        private var finishReason: String? = null
        private val content = StringBuilder()
        private val reasoning = StringBuilder()
        private val calls = sortedMapOf<Int, PartialCall>()

        fun add(delta: ZaiChunk.Delta) {
            delta.finishReason?.let { finishReason = it }
            delta.content?.let(content::append)
            delta.reasoning?.let(reasoning::append)
            delta.toolCalls.forEach { part ->
                val call = calls.getOrPut(part.index) { PartialCall() }
                part.id?.takeIf { it.isNotEmpty() }?.let { call.id = it }
                part.name?.takeIf { it.isNotEmpty() }?.let { call.name = it }
                part.arguments?.let(call.arguments::append)
            }
        }

        fun build() = ZaiReply(
            finishReason,
            content.toString(),
            reasoning.toString(),
            calls.values.map { ZaiToolCall(it.id, it.name, it.arguments.toString()) },
        )

        private class PartialCall {
            var id = ""
            var name = ""
            val arguments = StringBuilder()
        }
    }

    internal fun buildRequestBody(messages: List<ZaiMessage>, tools: List<ZaiTool> = emptyList()): String {
        val root = mapper.createObjectNode()
        root.put("model", props.model)
        root.put("stream", true)
        // Streams tool call arguments; recommended alongside stream for GLM-5.x.
        root.put("tool_stream", true)
        root.put("temperature", props.temperature)
        root.put("top_p", props.topP)
        root.put("max_tokens", props.maxTokens)
        root.put("reasoning_effort", props.reasoningEffort)
        root.putObject("thinking").apply {
            put("type", "enabled")
            // Earlier turns' reasoning isn't sent back: the browser could forge it, and it costs tokens.
            // Within one reply, the backend returns its own reasoning with a tool call.
            put("clear_thinking", true)
        }
        val array = root.putArray("messages")
        messages.forEach { m ->
            array.addObject().apply {
                put("role", m.role)
                put("content", m.content)
                if (!m.reasoning.isNullOrEmpty()) put("reasoning_content", m.reasoning)
                m.toolCallId?.let { put("tool_call_id", it) }
                if (m.toolCalls.isNotEmpty()) {
                    val calls = putArray("tool_calls")
                    m.toolCalls.forEach { call ->
                        calls.addObject().apply {
                            put("id", call.id)
                            put("type", "function")
                            putObject("function").apply {
                                put("name", call.name)
                                put("arguments", call.arguments)
                            }
                        }
                    }
                }
            }
        }
        if (tools.isNotEmpty()) {
            val definitions = root.putArray("tools")
            tools.forEach { tool ->
                definitions.addObject().apply {
                    put("type", "function")
                    putObject("function").apply {
                        put("name", tool.name)
                        put("description", tool.description)
                        set("parameters", mapper.valueToTree<JsonNode>(tool.parameters))
                    }
                }
            }
            root.put("tool_choice", "auto")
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
            toolCalls = delta?.get("tool_calls")?.let(::parseToolCalls).orEmpty(),
        )
    }

    private fun parseToolCalls(calls: JsonNode): List<ZaiToolCallDelta> =
        (0 until calls.size()).map { position ->
            val call = calls.get(position)
            val function = call.get("function")
            ZaiToolCallDelta(
                index = call.get("index")?.asInt() ?: position,
                id = call.textOrNull("id"),
                name = function?.textOrNull("name"),
                arguments = function?.textOrNull("arguments"),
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
