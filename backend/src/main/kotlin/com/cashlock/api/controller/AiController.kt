package com.cashlock.api.controller

import com.cashlock.api.config.AiProperties
import com.cashlock.api.model.ai.AiChatRequestDto
import com.cashlock.api.service.AiService
import com.cashlock.api.service.RateLimitService
import jakarta.validation.Valid
import org.springframework.http.HttpStatus
import org.springframework.http.MediaType
import org.springframework.http.ResponseEntity
import org.springframework.security.core.annotation.AuthenticationPrincipal
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.RequestBody
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RestController
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter
import java.util.UUID

@RestController
@RequestMapping("/api/v1/ai")
class AiController(
    private val service: AiService,
    private val props: AiProperties,
    private val rateLimitService: RateLimitService,
) {

    companion object {
        private const val RETRY_AFTER_HEADER = "Retry-After"
        private const val RETRY_AFTER_SECONDS = "60"
    }

    /** Streams the assistant's reply as server-sent events (see [AiService] for the event names). */
    @PostMapping("/chat", produces = [MediaType.TEXT_EVENT_STREAM_VALUE])
    fun chat(
        @AuthenticationPrincipal userId: UUID,
        @Valid @RequestBody request: AiChatRequestDto,
    ): ResponseEntity<SseEmitter> {
        if (!service.isConfigured) return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).build()
        if (!rateLimitService.checkAiLimit(userId, props.requestsPerMinute, props.requestsPerDay)) {
            return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                .header(RETRY_AFTER_HEADER, RETRY_AFTER_SECONDS).build()
        }

        val messages = service.prepareMessages(userId, request)
        return ResponseEntity.ok()
            // Stop proxies from buffering the stream.
            .header("X-Accel-Buffering", "no")
            .header("Cache-Control", "no-cache")
            .body(service.stream(messages))
    }
}
