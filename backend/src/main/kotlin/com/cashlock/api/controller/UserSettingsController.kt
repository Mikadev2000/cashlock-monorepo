package com.cashlock.api.controller

import com.cashlock.api.model.UpdateUserSettingsDto
import com.cashlock.api.model.UserSettingsDto
import com.cashlock.api.service.RateLimitService
import com.cashlock.api.service.UserSettingsService
import jakarta.validation.Valid
import org.springframework.http.ResponseEntity
import org.springframework.security.core.annotation.AuthenticationPrincipal
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PutMapping
import org.springframework.web.bind.annotation.RequestBody
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RestController
import java.util.UUID

@RestController
@RequestMapping("/api/v1/settings")
class UserSettingsController(
    private val service: UserSettingsService,
    private val rateLimitService: RateLimitService,
) {

    companion object {
        private const val RETRY_AFTER_HEADER = "Retry-After"
        private const val RETRY_AFTER_SECONDS = "60"
    }

    @GetMapping
    fun get(@AuthenticationPrincipal userId: UUID): ResponseEntity<UserSettingsDto> {
        if (!rateLimitService.checkLimit(userId)) return tooMany()
        return ResponseEntity.ok(service.get(userId))
    }

    @PutMapping
    fun update(
        @AuthenticationPrincipal userId: UUID,
        @Valid @RequestBody dto: UpdateUserSettingsDto,
    ): ResponseEntity<UserSettingsDto> {
        if (!rateLimitService.checkLimit(userId)) return tooMany()
        return ResponseEntity.ok(service.update(userId, dto))
    }

    private fun <T : Any> tooMany(): ResponseEntity<T> =
        ResponseEntity.status(429).header(RETRY_AFTER_HEADER, RETRY_AFTER_SECONDS).build()
}
