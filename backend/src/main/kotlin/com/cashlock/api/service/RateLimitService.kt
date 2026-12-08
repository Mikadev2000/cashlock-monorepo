package com.cashlock.api.service

import org.springframework.data.redis.core.StringRedisTemplate
import org.springframework.stereotype.Service
import java.util.UUID
import java.util.concurrent.TimeUnit

@Service
class RateLimitService(private val redis: StringRedisTemplate) {

    /** General API limit: [maxRequests] per minute per user. */
    fun checkLimit(userId: UUID, maxRequests: Int = 100): Boolean =
        check("rate:$userId", windowSeconds = 60, maxRequests = maxRequests)

    /**
     * Ask AI limit, counted apart from the general one: [perMinute] and [perDay] per user.
     * The daily counter only grows when the per-minute check passes.
     */
    fun checkAiLimit(userId: UUID, perMinute: Int, perDay: Int): Boolean =
        check("rate:ai:min:$userId", windowSeconds = 60, maxRequests = perMinute) &&
            check("rate:ai:day:$userId", windowSeconds = 86_400, maxRequests = perDay)

    private fun check(prefix: String, windowSeconds: Long, maxRequests: Int): Boolean {
        val key = "$prefix:${System.currentTimeMillis() / (windowSeconds * 1000)}"

        val count = redis.opsForValue().increment(key) ?: 1

        if (count == 1L) {
            // First request this window: set expiry so the key cleans itself up
            redis.expire(key, windowSeconds * 2, TimeUnit.SECONDS)
        }

        return count <= maxRequests
    }
}
