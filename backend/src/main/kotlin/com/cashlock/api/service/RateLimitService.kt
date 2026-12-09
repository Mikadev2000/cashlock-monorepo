package com.cashlock.api.service

import org.springframework.data.redis.core.StringRedisTemplate
import org.springframework.stereotype.Service
import java.util.UUID
import java.util.concurrent.TimeUnit

/** Outcome of [RateLimitService.checkAiLimit]. */
enum class AiLimit {
    OK,
    /** This user's per-minute or per-day limit. */
    USER,
    /** The daily cap across all users. */
    GLOBAL,
}

@Service
class RateLimitService(private val redis: StringRedisTemplate) {

    companion object {
        const val DAY_SECONDS = 86_400L
        private const val AI_GLOBAL_DAY = "rate:ai:global:day"
    }

    /** General API limit: [maxRequests] per minute per user. */
    fun checkLimit(userId: UUID, maxRequests: Int = 100): Boolean =
        check("rate:$userId", windowSeconds = 60, maxRequests = maxRequests)

    /**
     * Ask AI limit, counted apart from the general one: [perMinute] and [perDay] per user, then
     * [globalPerDay] Z.AI calls across all users. Each counter only grows when the checks before it
     * pass. Day windows are UTC days.
     */
    fun checkAiLimit(userId: UUID, perMinute: Int, perDay: Int, globalPerDay: Int): AiLimit = when {
        !check("rate:ai:min:$userId", windowSeconds = 60, maxRequests = perMinute) -> AiLimit.USER
        !check("rate:ai:day:$userId", windowSeconds = DAY_SECONDS, maxRequests = perDay) -> AiLimit.USER
        !check(AI_GLOBAL_DAY, windowSeconds = DAY_SECONDS, maxRequests = globalPerDay) -> AiLimit.GLOBAL
        else -> AiLimit.OK
    }

    /**
     * Counts a further Z.AI call, made within a request [checkAiLimit] already allowed, towards the
     * global cap. It isn't refused (the reply is under way), but the next request is once the cap is
     * passed, so the cap can be overshot by at most two calls per reply in progress.
     */
    fun countExtraAiCall() {
        increment(AI_GLOBAL_DAY, windowSeconds = DAY_SECONDS)
    }

    /** Seconds until the current window of [windowSeconds] ends. */
    fun secondsUntilReset(windowSeconds: Long, nowMillis: Long = System.currentTimeMillis()): Long =
        windowSeconds - (nowMillis / 1000) % windowSeconds

    private fun check(prefix: String, windowSeconds: Long, maxRequests: Int): Boolean =
        increment(prefix, windowSeconds) <= maxRequests

    private fun increment(prefix: String, windowSeconds: Long): Long {
        val key = "$prefix:${System.currentTimeMillis() / (windowSeconds * 1000)}"

        val count = redis.opsForValue().increment(key) ?: 1

        if (count == 1L) {
            // First request this window: set expiry so the key cleans itself up
            redis.expire(key, windowSeconds * 2, TimeUnit.SECONDS)
        }

        return count
    }
}
