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

/** One message sent to the model. `reasoning` is sent back as `reasoning_content` for multi-turn. */
data class ZaiMessage(
    val role: String,
    val content: String,
    val reasoning: String? = null,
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

    /**
     * Streams a chat completion, calling [onDelta] for each piece of reasoning or answer text.
     * Blocks until the stream ends, [isCancelled] turns true, or an error is thrown.
     * Returns the upstream finish reason (`stop`, `length`, `sensitive`, …) if one was sent.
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

        val response = http.send(request, HttpResponse.BodyHandlers.ofLines())
        if (response.statusCode() != 200) {
            // The error body is Z.AI's own error (code + explanation), not the user's data.
            val body = response.body().use { lines -> lines.limit(20).toList().joinToString(" ") }
            val (code, message) = describeError(body)
            log.warn(
                "Z.AI chat request failed: HTTP {} code={} message={}",
                response.statusCode(), code, message,
            )
            throw ZaiException("Upstream returned HTTP ${response.statusCode()} ($code)", response.statusCode())
        }

        var finishReason: String? = null
        response.body().use { lines ->
            val iterator = lines.iterator()
            while (!isCancelled() && iterator.hasNext()) {
                when (val chunk = parseLine(iterator.next())) {
                    null -> continue
                    ZaiChunk.Done -> break
                    is ZaiChunk.Delta -> {
                        chunk.finishReason?.let { finishReason = it }
                        if (!chunk.reasoning.isNullOrEmpty() || !chunk.content.isNullOrEmpty()) onDelta(chunk)
                    }
                }
            }
        }
        return finishReason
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
            // Keep earlier turns' reasoning in context; the client sends it back with each message.
            put("clear_thinking", false)
        }
        val array = root.putArray("messages")
        messages.forEach { m ->
            array.addObject().apply {
                put("role", m.role)
                put("content", m.content)
                if (!m.reasoning.isNullOrEmpty()) put("reasoning_content", m.reasoning)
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
            log.warn("Z.AI stream returned an error: code={} message={}", code, error.textOrNull("message"))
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

    /** Pulls `error.code` and `error.message` out of an error body; falls back to the raw text, shortened. */
    internal fun describeError(body: String): Pair<String, String> {
        val error = runCatching { mapper.readTree(body).get("error") }.getOrNull()
        val code = error?.textOrNull("code") ?: "unknown"
        val message = error?.textOrNull("message") ?: body.take(300).ifBlank { "(empty body)" }
        return code to message
    }

    private fun JsonNode.textOrNull(field: String): String? =
        get(field)?.takeUnless { it.isNull }?.asString()
}
