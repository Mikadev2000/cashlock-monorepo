package com.cashlock.api.ai

import com.cashlock.api.config.AiProperties
import org.junit.jupiter.api.Test
import tools.jackson.databind.json.JsonMapper
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith
import kotlin.test.assertFalse
import kotlin.test.assertNull
import kotlin.test.assertTrue

class ZaiClientTest {

    private val mapper = JsonMapper()
    private val client = ZaiClient(AiProperties(apiKey = "test", reasoningEffort = "high"), mapper)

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
    fun `describes an upstream error body`() {
        assertEquals(
            "1113" to "Insufficient balance",
            client.describeError("""{"error":{"code":"1113","message":"Insufficient balance"}}"""),
        )
        assertEquals("unknown" to "Too Many Requests", client.describeError("Too Many Requests"))
        assertEquals("unknown" to "(empty body)", client.describeError(""))
    }

    @Test
    fun `request body uses the recommended GLM settings and sends reasoning back`() {
        val body = mapper.readTree(
            client.buildRequestBody(
                listOf(
                    ZaiMessage("system", "summary"),
                    ZaiMessage("user", "hi"),
                    ZaiMessage("assistant", "hello", reasoning = "greeting"),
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
        assertFalse(body.get("thinking").get("clear_thinking").asBoolean())

        val messages = body.get("messages")
        assertEquals(3, messages.size())
        assertNull(messages.get(1).get("reasoning_content"))
        assertEquals("greeting", messages.get(2).get("reasoning_content").asString())
    }
}
