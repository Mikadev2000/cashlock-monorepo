package com.cashlock.api.config

import com.cashlock.api.model.ai.AiChatRequestDto
import org.junit.jupiter.api.Test
import org.springframework.mock.web.MockFilterChain
import org.springframework.mock.web.MockHttpServletRequest
import org.springframework.mock.web.MockHttpServletResponse
import kotlin.test.assertEquals
import kotlin.test.assertNotNull
import kotlin.test.assertNull

class AiRequestSizeFilterTest {

    private val filter = AiRequestSizeFilter()

    private fun run(uri: String, body: ByteArray?): Pair<MockHttpServletResponse, MockFilterChain> {
        val request = MockHttpServletRequest("POST", uri)
        if (body != null) request.setContent(body)
        val response = MockHttpServletResponse()
        val chain = MockFilterChain()
        filter.doFilter(request, response, chain)
        return response to chain
    }

    @Test
    fun `lets a normal Ask AI request through`() {
        val (response, chain) = run("/api/v1/ai/chat", """{"messages":[]}""".toByteArray())
        assertEquals(200, response.status)
        assertNotNull(chain.request)
    }

    @Test
    fun `refuses an oversized Ask AI body before it is parsed`() {
        val (response, chain) = run("/api/v1/ai/chat", ByteArray(AiChatRequestDto.MAX_BODY_BYTES.toInt() + 1))
        assertEquals(413, response.status)
        assertNull(chain.request)
    }

    @Test
    fun `refuses an Ask AI body without a length`() {
        val (response, chain) = run("/api/v1/ai/chat", null)
        assertEquals(411, response.status)
        assertNull(chain.request)
    }

    @Test
    fun `leaves other endpoints alone`() {
        val (_, chain) = run("/api/v1/transactions", ByteArray(AiChatRequestDto.MAX_BODY_BYTES.toInt() + 1))
        assertNotNull(chain.request)
    }
}
