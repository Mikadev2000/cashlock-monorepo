package com.cashlock.api.service

import io.mockk.every
import io.mockk.mockk
import org.junit.jupiter.api.Test
import org.springframework.data.redis.core.StringRedisTemplate
import org.springframework.data.redis.core.ValueOperations
import java.util.UUID
import kotlin.test.assertEquals

class RateLimitServiceTest {

    private val counters = mutableMapOf<String, Long>()
    private val ops = mockk<ValueOperations<String, String>> {
        every { increment(any()) } answers {
            val key = firstArg<String>()
            counters.merge(key, 1L, Long::plus)
        }
    }
    private val redis = mockk<StringRedisTemplate>(relaxed = true) {
        every { opsForValue() } returns ops
    }
    private val service = RateLimitService(redis)

    @Test
    fun `ask ai limit trips per user and then across all users`() {
        val alice = UUID.randomUUID()
        repeat(2) { assertEquals(AiLimit.OK, service.checkAiLimit(alice, 10, 2, 3)) }
        assertEquals(AiLimit.USER, service.checkAiLimit(alice, 10, 2, 3))

        val bob = UUID.randomUUID()
        assertEquals(AiLimit.OK, service.checkAiLimit(bob, 10, 2, 3))
        assertEquals(AiLimit.GLOBAL, service.checkAiLimit(bob, 10, 2, 3))
    }

    @Test
    fun `a request refused for the user doesn't count towards the global cap`() {
        val alice = UUID.randomUUID()
        repeat(5) { service.checkAiLimit(alice, 1, 100, 100) }

        assertEquals(1L, counters.entries.single { it.key.startsWith("rate:ai:global:day:") }.value)
    }

    @Test
    fun `extra calls in a reply count towards the global cap`() {
        val alice = UUID.randomUUID()
        assertEquals(AiLimit.OK, service.checkAiLimit(alice, 10, 10, 3))
        repeat(2) { service.countExtraAiCall() }

        assertEquals(AiLimit.GLOBAL, service.checkAiLimit(UUID.randomUUID(), 10, 10, 3))
    }

    @Test
    fun `seconds until reset counts down to the end of the window`() {
        assertEquals(86_400L, service.secondsUntilReset(86_400, nowMillis = 0))
        assertEquals(1L, service.secondsUntilReset(86_400, nowMillis = 86_399_000))
    }
}
