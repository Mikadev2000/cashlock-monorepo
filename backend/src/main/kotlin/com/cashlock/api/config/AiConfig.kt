package com.cashlock.api.config

import org.springframework.boot.context.properties.ConfigurationProperties
import org.springframework.boot.context.properties.EnableConfigurationProperties
import org.springframework.context.annotation.Configuration
import java.time.Duration

/** Z.AI (GLM) chat settings, bound from `cashlock.ai.*` in application.yml. */
@ConfigurationProperties(prefix = "cashlock.ai")
data class AiProperties(
    /** Z.AI API key. Blank disables the Ask AI endpoint (it returns 503). */
    val apiKey: String = "",
    val baseUrl: String = "https://api.z.ai/api/paas/v4",
    val model: String = "glm-5.3",
    /** low | high | max. GLM-5.3 always reasons; this controls how long. */
    val reasoningEffort: String = "high",
    val temperature: Double = 1.0,
    val topP: Double = 0.95,
    val maxTokens: Int = 2048,
    val connectTimeout: Duration = Duration.ofSeconds(10),
    /** Upper bound for a whole streamed reply, reasoning included. */
    val streamTimeout: Duration = Duration.ofMinutes(3),
    val requestsPerMinute: Int = 10,
    val requestsPerDay: Int = 100,
    /**
     * Z.AI calls per UTC day across all users: a spending cap however many accounts exist. A request
     * counts once, plus once for each call after a search.
     */
    val globalRequestsPerDay: Int = 500,
    /** Concurrent upstream streams across all users; more are refused with 503. */
    val maxConcurrentStreams: Int = 8,
    /** Concurrent streams per user; more are refused with 429. */
    val maxStreamsPerUser: Int = 1,
) {
    val isConfigured: Boolean get() = apiKey.isNotBlank()
}

@Configuration
@EnableConfigurationProperties(AiProperties::class)
class AiConfig
