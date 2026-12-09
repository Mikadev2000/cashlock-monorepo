package com.cashlock.api.controller

import com.cashlock.api.model.BillActivityDto
import com.cashlock.api.model.ForecastDto
import com.cashlock.api.model.UpdateForecastDto
import com.cashlock.api.service.ForecastService
import com.cashlock.api.service.RateLimitService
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
@RequestMapping("/api/v1/forecast")
class ForecastController(
    private val service: ForecastService,
    private val rateLimitService: RateLimitService,
) {

    companion object {
        private const val RETRY_AFTER_HEADER = "Retry-After"
        private const val RETRY_AFTER_SECONDS = "60"
    }

    @GetMapping
    fun get(@AuthenticationPrincipal userId: UUID): ResponseEntity<ForecastDto> {
        if (!rateLimitService.checkLimit(userId)) return tooMany()
        return ResponseEntity.ok(service.get(userId))
    }

    @GetMapping("/bill-activity")
    fun billActivity(@AuthenticationPrincipal userId: UUID): ResponseEntity<List<BillActivityDto>> {
        if (!rateLimitService.checkLimit(userId)) return tooMany()
        return ResponseEntity.ok(service.billActivity(userId))
    }

    @PutMapping
    fun save(
        @AuthenticationPrincipal userId: UUID,
        @Valid @RequestBody dto: UpdateForecastDto,
    ): ResponseEntity<ForecastDto> {
        if (!rateLimitService.checkLimit(userId)) return tooMany()
        return ResponseEntity.ok(service.save(userId, dto))
    }

    private fun <T : Any> tooMany(): ResponseEntity<T> =
        ResponseEntity.status(429).header(RETRY_AFTER_HEADER, RETRY_AFTER_SECONDS).build()
}
