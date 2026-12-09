package com.cashlock.api.service

import com.cashlock.api.ai.ZaiClient
import com.cashlock.api.config.AiProperties
import com.cashlock.api.model.ai.AiChatMessageDto
import com.cashlock.api.model.ai.AiChatRequestDto
import io.mockk.every
import io.mockk.mockk
import jakarta.validation.Validation
import org.junit.jupiter.api.Test
import org.springframework.http.HttpStatus
import org.springframework.web.server.ResponseStatusException
import java.time.LocalDate
import java.util.UUID
import java.util.concurrent.TimeUnit
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith
import kotlin.test.assertTrue

class AiServiceTest {

    private val userId = UUID.randomUUID()
    private val today = LocalDate.of(2026, 12, 9)
    private val contextBuilder = mockk<AiContextBuilder> {
        every { build(any(), any()) } returns """{"thisWeek":{}}"""
    }
    private val client = mockk<ZaiClient>()
    private val service = AiService(
        AiProperties(apiKey = "test", maxConcurrentStreams = 2, maxStreamsPerUser = 1),
        client,
        contextBuilder,
    )
    private val validator = Validation.buildDefaultValidatorFactory().validator

    private fun user(text: String) = AiChatMessageDto("user", text)
    private fun assistant(text: String) = AiChatMessageDto("assistant", text)

    private fun assertBadRequest(request: AiChatRequestDto) {
        val error = assertFailsWith<ResponseStatusException> { service.validate(request) }
        assertEquals(HttpStatus.BAD_REQUEST, error.statusCode)
    }

    @Test
    fun `starts with a system message that carries the summary`() {
        val messages = service.prepareMessages(userId, listOf(user("How much this week?")), today)

        assertEquals("system", messages[0].role)
        assertTrue(messages[0].content.endsWith("""{"thisWeek":{}}"""))
        assertEquals("How much this week?", messages[1].content)
    }

    @Test
    fun `rejects a conversation that doesn't end with the user`() {
        assertBadRequest(AiChatRequestDto(listOf(user("q"), assistant("a"))))
    }

    @Test
    fun `rejects an over-long user message`() {
        assertBadRequest(AiChatRequestDto(listOf(user("x".repeat(AiChatMessageDto.MAX_USER_CHARS + 1)))))
    }

    @Test
    fun `rejects a conversation over the total size`() {
        val big = assistant("x".repeat(AiChatMessageDto.MAX_ASSISTANT_CHARS))
        val request = AiChatRequestDto(
            listOf(user("q"), big, user("q"), big, user("q"), big, user("q"), big, user("latest"))
        )
        assertBadRequest(request)
    }

    @Test
    fun `bean validation caps message count and assistant length`() {
        val tooMany = (1..6).flatMap { listOf(user("q$it"), assistant("a$it")) } + user("latest")
        assertTrue(validator.validate(AiChatRequestDto(tooMany)).isNotEmpty())

        val longAnswer = listOf(user("q"), assistant("x".repeat(AiChatMessageDto.MAX_ASSISTANT_CHARS + 1)), user("q"))
        assertTrue(validator.validate(AiChatRequestDto(longAnswer)).isNotEmpty())

        val fine = (1..5).flatMap { listOf(user("q$it"), assistant("a$it")) } + user("latest")
        assertTrue(validator.validate(AiChatRequestDto(fine)).isEmpty())
    }

    @Test
    fun `allows one reply at a time per user`() {
        val first = service.reserve(userId)

        val error = assertFailsWith<ResponseStatusException> { service.reserve(userId) }
        assertEquals(HttpStatus.CONFLICT, error.statusCode)

        service.reserve(UUID.randomUUID()).close() // other users aren't affected
        first.close()
        first.close() // a second close is harmless
        assertEquals(0, service.streamsInProgress(userId))
        service.reserve(userId).close()
    }

    @Test
    fun `refuses with 503 when every shared stream is taken, without holding the user's own`() {
        val a = service.reserve(UUID.randomUUID())
        val b = service.reserve(UUID.randomUUID())

        val error = assertFailsWith<ResponseStatusException> { service.reserve(userId) }
        assertEquals(HttpStatus.SERVICE_UNAVAILABLE, error.statusCode)
        assertEquals(0, service.streamsInProgress(userId))

        a.close()
        b.close()
    }

    @Test
    fun `releases the permit when the reply ends`() {
        every { client.streamChat(any(), any(), any()) } returns "stop"
        val permit = service.reserve(userId)

        service.stream(permit, service.prepareMessages(userId, listOf(user("q")), today))

        val deadline = System.nanoTime() + TimeUnit.SECONDS.toNanos(5)
        while (service.streamsInProgress(userId) > 0 && System.nanoTime() < deadline) Thread.sleep(10)
        assertEquals(0, service.streamsInProgress(userId))
    }
}
