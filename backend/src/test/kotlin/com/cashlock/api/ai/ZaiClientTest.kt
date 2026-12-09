package com.cashlock.api.ai

import com.cashlock.api.config.AiProperties
import com.sun.net.httpserver.HttpExchange
import com.sun.net.httpserver.HttpServer
import org.junit.jupiter.api.AfterEach
import org.junit.jupiter.api.Test
import tools.jackson.databind.json.JsonMapper
import java.net.InetSocketAddress
import java.time.Duration
import java.util.concurrent.CountDownLatch
import java.util.concurrent.Executors
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith
import kotlin.test.assertNull
import kotlin.test.assertTrue

class ZaiClientTest {

    private val mapper = JsonMapper()
    private val client = ZaiClient(AiProperties(apiKey = "test", reasoningEffort = "high"), mapper)

    private var server: HttpServer? = null
    private val release = CountDownLatch(1)

    @AfterEach
    fun stopServer() {
        release.countDown()
        server?.stop(0)
    }

    /** Starts a local server whose `/chat/completions` runs [handler]; returns a client pointed at it. */
    private fun clientFor(streamTimeout: Duration = Duration.ofSeconds(10), handler: (HttpExchange) -> Unit): ZaiClient {
        val s = HttpServer.create(InetSocketAddress("127.0.0.1", 0), 0)
        s.executor = Executors.newCachedThreadPool()
        s.createContext("/chat/completions") { ex -> ex.use { handler(it) } }
        s.start()
        server = s
        val props = AiProperties(
            apiKey = "test",
            baseUrl = "http://127.0.0.1:${s.address.port}",
            streamTimeout = streamTimeout,
        )
        return ZaiClient(props, mapper)
    }

    private fun HttpExchange.writeLine(line: String) {
        responseBody.write("$line\n\n".toByteArray())
        responseBody.flush()
    }

    /** Holds the response open until the test ends (released in [stopServer]). */
    private fun stall() = release.await()

    private fun answer(text: String, finish: String? = null) =
        """data: {"choices":[{"index":0,"delta":{"content":"$text"},"finish_reason":${finish?.let { "\"$it\"" } ?: "null"}}]}"""

    @Test
    fun `parses reasoning and answer deltas`() {
        val reasoning = client.parseLine(
            """data: {"choices":[{"index":0,"delta":{"reasoning_content":"Let me add"},"finish_reason":null}]}"""
        )
        assertEquals(ZaiChunk.Delta("Let me add", null, null), reasoning)

        val answer = client.parseLine(
            """data: {"choices":[{"index":0,"delta":{"content":"£42"},"finish_reason":null}]}"""
        )
        assertEquals(ZaiChunk.Delta(null, "£42", null), answer)
    }

    @Test
    fun `reads the finish reason from the last chunk`() {
        val last = client.parseLine(
            """data: {"choices":[{"index":0,"delta":{"content":""},"finish_reason":"stop"}],"usage":{}}"""
        )
        assertEquals("stop", (last as ZaiChunk.Delta).finishReason)
    }

    @Test
    fun `recognises the terminator and skips other lines`() {
        assertEquals(ZaiChunk.Done, client.parseLine("data: [DONE]"))
        assertNull(client.parseLine(""))
        assertNull(client.parseLine(": keep-alive"))
        assertNull(client.parseLine("""data: {"choices":[]}"""))
    }

    @Test
    fun `throws on an error chunk`() {
        assertFailsWith<ZaiException> {
            client.parseLine("""data: {"error":{"code":"1301","message":"blocked"}}""")
        }
    }

    @Test
    fun `reads only the code from an upstream error body`() {
        assertEquals("1113", client.errorCode("""{"error":{"code":"1113","message":"Insufficient balance"}}"""))
        assertEquals("unknown", client.errorCode("Too Many Requests"))
        assertEquals("unknown", client.errorCode(""))
    }

    @Test
    fun `request body uses the recommended GLM settings and sends no earlier reasoning`() {
        val body = mapper.readTree(
            client.buildRequestBody(
                listOf(
                    ZaiMessage("system", "summary"),
                    ZaiMessage("user", "hi"),
                    ZaiMessage("assistant", "hello"),
                )
            )
        )

        assertEquals("glm-5.3", body.get("model").asString())
        assertTrue(body.get("stream").asBoolean())
        assertTrue(body.get("tool_stream").asBoolean())
        assertEquals(1.0, body.get("temperature").asDouble())
        assertEquals(0.95, body.get("top_p").asDouble())
        assertEquals("high", body.get("reasoning_effort").asString())
        assertEquals("enabled", body.get("thinking").get("type").asString())
        assertTrue(body.get("thinking").get("clear_thinking").asBoolean())

        val messages = body.get("messages")
        assertEquals(3, messages.size())
        (0 until messages.size()).forEach { assertNull(messages.get(it).get("reasoning_content")) }
    }

    @Test
    fun `streams deltas and returns the finish reason`() {
        val zai = clientFor { ex ->
            ex.sendResponseHeaders(200, 0)
            ex.writeLine(answer("You spent "))
            ex.writeLine(answer("£42.", finish = "stop"))
            ex.writeLine("data: [DONE]")
        }
        val text = StringBuilder()

        val finish = zai.streamChat(listOf(ZaiMessage("user", "q"))) { text.append(it.content.orEmpty()) }

        assertEquals("stop", finish.finishReason)
        assertEquals("You spent £42.", text.toString())
    }

    @Test
    fun `gives up on an upstream that stalls mid-stream`() {
        val zai = clientFor(streamTimeout = Duration.ofSeconds(1)) { ex ->
            ex.sendResponseHeaders(200, 0)
            ex.writeLine(answer("partial"))
            stall() // never finishes on its own
        }

        val started = System.nanoTime()
        assertFailsWith<ZaiException> { zai.streamChat(listOf(ZaiMessage("user", "q"))) {} }
        assertTrue(Duration.ofNanos(System.nanoTime() - started) < Duration.ofSeconds(5))
    }

    @Test
    fun `stops promptly once cancelled`() {
        var cancelled = false
        val zai = clientFor { ex ->
            ex.sendResponseHeaders(200, 0)
            ex.writeLine(answer("partial"))
            stall()
        }

        val started = System.nanoTime()
        zai.streamChat(listOf(ZaiMessage("user", "q")), isCancelled = { cancelled }) { cancelled = true }
        assertTrue(Duration.ofNanos(System.nanoTime() - started) < Duration.ofSeconds(5))
    }

    @Test
    fun `reports the status and code of a failed request`() {
        val zai = clientFor { ex ->
            val body = """{"error":{"code":"1302","message":"rate limited for: your question"}}""".toByteArray()
            ex.sendResponseHeaders(429, body.size.toLong())
            ex.responseBody.write(body)
        }

        val error = assertFailsWith<ZaiException> { zai.streamChat(listOf(ZaiMessage("user", "q"))) {} }
        assertEquals(429, error.status)
        assertTrue(error.message!!.contains("1302"))
    }

    @Test
    fun `sends tools and the messages of a tool round`() {
        val tool = ZaiTool("sum_spending", "Adds up", mapOf("type" to "object"))
        val call = ZaiToolCall("call_1", "sum_spending", """{"terms":["tea"]}""")

        val body = mapper.readTree(
            client.buildRequestBody(
                listOf(
                    ZaiMessage("assistant", "", reasoning = "search first", toolCalls = listOf(call)),
                    ZaiMessage("tool", """{"total":1}""", toolCallId = "call_1"),
                ),
                listOf(tool),
            )
        )

        assertEquals("auto", body.get("tool_choice").asString())
        assertEquals("sum_spending", body.get("tools").get(0).get("function").get("name").asString())
        assertEquals("object", body.get("tools").get(0).get("function").get("parameters").get("type").asString())
        val assistant = body.get("messages").get(0)
        assertEquals("search first", assistant.get("reasoning_content").asString())
        assertEquals(call.arguments, assistant.get("tool_calls").get(0).get("function").get("arguments").asString())
        assertEquals("call_1", body.get("messages").get(1).get("tool_call_id").asString())
    }

    @Test
    fun `leaves tools out when there are none`() {
        val body = mapper.readTree(client.buildRequestBody(listOf(ZaiMessage("user", "q"))))

        assertNull(body.get("tools"))
        assertNull(body.get("tool_choice"))
    }

    @Test
    fun `joins a tool call streamed in fragments`() {
        val zai = clientFor { ex ->
            ex.sendResponseHeaders(200, 0)
            ex.writeLine(
                """data: {"choices":[{"delta":{"tool_calls":[{"index":0,"id":"call_1","type":"function","function":{"name":"sum_spending","arguments":"{\"terms\":"}}]}}]}"""
            )
            ex.writeLine(
                """data: {"choices":[{"delta":{"tool_calls":[{"index":0,"function":{"arguments":"[\"tea\"]}"}}]},"finish_reason":"tool_calls"}]}"""
            )
            ex.writeLine("data: [DONE]")
        }

        val reply = zai.streamChat(listOf(ZaiMessage("user", "q"))) {}

        assertEquals(listOf(ZaiToolCall("call_1", "sum_spending", """{"terms":["tea"]}""")), reply.toolCalls)
        assertEquals("tool_calls", reply.finishReason)
    }
}
