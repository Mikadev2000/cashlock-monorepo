package com.cashlock.api.service

import org.springframework.data.redis.core.StringRedisTemplate
import org.springframework.stereotype.Service
import java.util.UUID
import java.util.concurrent.TimeUnit

@Service
class RateLimitService(private val redis: StringRedisTemplate) {

    fun checkLimit(userId: UUID, maxRequests: Int = 100): Boolean {
        val key = "rate:$userId:${System.currentTimeMillis() / 60_000}"

        val count = redis.opsForValue().increment(key) ?: 1

        if (count == 1L) {
            // First request this minute — set expiry so the key cleans itself up
            redis.expire(key, 2, TimeUnit.MINUTES)
        }

        return count <= maxRequests
    }
}
