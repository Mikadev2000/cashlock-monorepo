package com.cashlock.api.service

import com.cashlock.api.ai.ZaiChunk
import com.cashlock.api.ai.ZaiClient
import com.cashlock.api.ai.ZaiMessage
import com.cashlock.api.ai.ZaiReply
import com.cashlock.api.ai.ZaiTool
import com.cashlock.api.ai.ZaiToolCall
import com.cashlock.api.config.AiProperties
import com.cashlock.api.model.ai.AiChatMessageDto
import com.cashlock.api.model.ai.AiChatRequestDto
import io.mockk.every
import io.mockk.mockk
import io.mockk.verify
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
    private val searchTool = mockk<SpendingSearchTool> {
        every { run(any(), any(), any()) } returns """{"total":7}"""
        every { error(any()) } returns """{"error":"limit"}"""
    }
    private val rateLimit = mockk<RateLimitService>(relaxed = true)
    private val service = AiService(
        AiProperties(apiKey = "test", maxConcurrentStreams = 2, maxStreamsPerUser = 1),
        client,
        contextBuilder,
        searchTool,
        rateLimit,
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
        every { client.streamChat(any(), any(), any(), any()) } returns ZaiReply("stop")
        val permit = service.reserve(userId)

        service.stream(permit, userId, service.prepareMessages(userId, listOf(user("q")), today))

        val deadline = System.nanoTime() + TimeUnit.SECONDS.toNanos(5)
        while (service.streamsInProgress(userId) > 0 && System.nanoTime() < deadline) Thread.sleep(10)
        assertEquals(0, service.streamsInProgress(userId))
    }

    private val searchCall = ZaiToolCall("call_1", "sum_spending", "{}")

    /** Makes the model give [replies] in turn, recording what each call was sent. */
    private fun modelReplies(vararg replies: ZaiReply): List<Pair<List<ZaiMessage>, List<ZaiTool>>> {
        val sent = mutableListOf<Pair<List<ZaiMessage>, List<ZaiTool>>>()
        every { client.streamChat(any(), any(), any(), any()) } answers {
            val reply = replies[sent.size]
            sent += firstArg<List<ZaiMessage>>().toList() to secondArg<List<ZaiTool>>()
            if (reply.content.isNotEmpty()) {
                lastArg<(ZaiChunk.Delta) -> Unit>()(ZaiChunk.Delta(null, reply.content, null))
            }
            reply
        }
        return sent
    }

    private fun converse(isCancelled: () -> Boolean = { false }): Pair<String?, String> {
        val answer = StringBuilder()
        val finish = service.converse(userId, listOf(ZaiMessage("user", "q")), isCancelled) { _, text ->
            answer.append(text)
        }
        return finish to answer.toString()
    }

    @Test
    fun `runs a search for the signed-in user and answers from the result`() {
        val sent = modelReplies(
            ZaiReply("tool_calls", content = "Checking.", reasoning = "search", toolCalls = listOf(searchCall)),
            ZaiReply("stop", content = "£7."),
        )

        val (finish, answer) = converse()

        assertEquals("stop", finish)
        assertEquals("Checking.\n\n£7.", answer)
        verify(exactly = 1) { searchTool.run(userId, searchCall, any()) }
        verify(exactly = 1) { rateLimit.countExtraAiCall() }
        val followUp = sent[1].first
        assertEquals(ZaiMessage("assistant", "Checking.", "search", listOf(searchCall)), followUp[1])
        assertEquals(ZaiMessage("tool", """{"total":7}""", toolCallId = "call_1"), followUp[2])
    }

    @Test
    fun `a reply without a search counts no extra calls`() {
        modelReplies(ZaiReply("stop", content = "£7."))

        converse()

        verify(exactly = 0) { rateLimit.countExtraAiCall() }
    }

    @Test
    fun `stops offering the tool after the last round`() {
        val again = ZaiReply("tool_calls", toolCalls = listOf(searchCall))
        val sent = modelReplies(again, again, again)

        converse()

        assertEquals(AiService.MAX_TOOL_ROUNDS + 1, sent.size)
        assertTrue(sent.last().second.isEmpty())
        verify(exactly = AiService.MAX_TOOL_ROUNDS) { searchTool.run(any(), any(), any()) }
        verify(exactly = AiService.MAX_TOOL_ROUNDS) { rateLimit.countExtraAiCall() }
    }

    @Test
    fun `limits searches but answers every call`() {
        val calls = (1..6).map { ZaiToolCall("call_$it", "sum_spending", "{}") }
        val sent = modelReplies(ZaiReply("tool_calls", toolCalls = calls), ZaiReply("stop", content = "ok"))

        converse()

        verify(exactly = AiService.MAX_SEARCHES) { searchTool.run(any(), any(), any()) }
        assertEquals(calls.map { it.id }, sent[1].first.filter { it.role == "tool" }.map { it.toolCallId })
    }

    @Test
    fun `doesn't search once the reply is cancelled`() {
        var cancelled = false
        every { client.streamChat(any(), any(), any(), any()) } answers {
            cancelled = true
            ZaiReply("tool_calls", toolCalls = listOf(searchCall))
        }

        converse { cancelled }

        verify(exactly = 0) { searchTool.run(any(), any(), any()) }
    }
}
