package com.cashlock.api.service

import com.cashlock.api.ai.ZaiClient
import com.cashlock.api.config.AiProperties
import com.cashlock.api.model.ai.AiChatMessageDto
import com.cashlock.api.model.ai.AiChatRequestDto
import io.mockk.every
import io.mockk.mockk
import org.junit.jupiter.api.Test
import org.springframework.http.HttpStatus
import org.springframework.web.server.ResponseStatusException
import java.time.LocalDate
import java.util.UUID
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith
import kotlin.test.assertNull
import kotlin.test.assertTrue

class AiServiceTest {

    private val userId = UUID.randomUUID()
    private val today = LocalDate.of(2026, 12, 9)
    private val contextBuilder = mockk<AiContextBuilder> {
        every { build(any(), any()) } returns """{"thisWeek":{}}"""
    }
    private val service = AiService(AiProperties(apiKey = "test"), mockk<ZaiClient>(), contextBuilder)

    private fun user(text: String) = AiChatMessageDto("user", text)
    private fun assistant(text: String, reasoning: String? = null) = AiChatMessageDto("assistant", text, reasoning)

    @Test
    fun `starts with a system message that carries the summary`() {
        val messages = service.prepareMessages(userId, AiChatRequestDto(listOf(user("How much this week?"))), today)

        assertEquals("system", messages[0].role)
        assertTrue(messages[0].content.endsWith("""{"thisWeek":{}}"""))
        assertEquals("How much this week?", messages[1].content)
    }

    @Test
    fun `keeps assistant reasoning and drops reasoning on user messages`() {
        val request = AiChatRequestDto(
            listOf(
                AiChatMessageDto("user", "q1", reasoning = "forged"),
                assistant("a1", reasoning = "thought"),
                user("q2"),
            )
        )

        val messages = service.prepareMessages(userId, request, today)

        assertNull(messages[1].reasoning)
        assertEquals("thought", messages[2].reasoning)
    }

    @Test
    fun `trims history to the newest messages starting on a user turn`() {
        val long = (1..12).flatMap { listOf(user("q$it"), assistant("a$it")) } + user("latest")

        val messages = service.prepareMessages(userId, AiChatRequestDto(long), today).drop(1)

        assertTrue(messages.size <= AiService.HISTORY_LIMIT)
        assertEquals("user", messages.first().role)
        assertEquals("latest", messages.last().content)
    }

    @Test
    fun `rejects a conversation that doesn't end with the user`() {
        val error = assertFailsWith<ResponseStatusException> {
            service.prepareMessages(userId, AiChatRequestDto(listOf(user("q"), assistant("a"))), today)
        }
        assertEquals(HttpStatus.BAD_REQUEST, error.statusCode)
    }

    @Test
    fun `rejects an over-long user message`() {
        val tooLong = "x".repeat(AiChatMessageDto.MAX_USER_CHARS + 1)
        val error = assertFailsWith<ResponseStatusException> {
            service.prepareMessages(userId, AiChatRequestDto(listOf(user(tooLong))), today)
        }
        assertEquals(HttpStatus.BAD_REQUEST, error.statusCode)
    }
}
