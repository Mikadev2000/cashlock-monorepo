package com.cashlock.api.controller

import com.cashlock.api.model.CreateLocationDto
import com.cashlock.api.model.LocationDto
import com.cashlock.api.service.LocationService
import com.cashlock.api.service.RateLimitService
import org.springframework.http.ResponseEntity
import org.springframework.security.core.annotation.AuthenticationPrincipal
import org.springframework.web.bind.annotation.*
import java.util.UUID

@RestController
@RequestMapping("/api/v1/locations")
class LocationController(
    private val service: LocationService,
    private val rateLimitService: RateLimitService
) {

    companion object {
        private const val RETRY_AFTER_HEADER = "Retry-After"
        private const val RETRY_AFTER_SECONDS = "60"
    }

    @GetMapping
    fun list(@AuthenticationPrincipal userId: UUID): ResponseEntity<List<LocationDto>> {
        if (!rateLimitService.checkLimit(userId)) {
            return ResponseEntity.status(429).header(RETRY_AFTER_HEADER, RETRY_AFTER_SECONDS).build()
        }
        return ResponseEntity.ok(service.findByUser(userId))
    }

    @PostMapping
    fun create(
        @AuthenticationPrincipal userId: UUID,
        @RequestBody dto: CreateLocationDto
    ): ResponseEntity<LocationDto> {
        if (!rateLimitService.checkLimit(userId)) {
            return ResponseEntity.status(429).header(RETRY_AFTER_HEADER, RETRY_AFTER_SECONDS).build()
        }
        return ResponseEntity.status(201).body(service.create(dto, userId))
    }

    @PutMapping("/{id}")
    fun update(
        @AuthenticationPrincipal userId: UUID,
        @PathVariable id: UUID,
        @RequestBody dto: CreateLocationDto
    ): ResponseEntity<LocationDto> {
        if (!rateLimitService.checkLimit(userId)) {
            return ResponseEntity.status(429).header(RETRY_AFTER_HEADER, RETRY_AFTER_SECONDS).build()
        }
        val result = service.update(id, dto, userId) ?: return ResponseEntity.notFound().build()
        return ResponseEntity.ok(result)
    }

    @DeleteMapping("/{id}")
    fun delete(
        @AuthenticationPrincipal userId: UUID,
        @PathVariable id: UUID
    ): ResponseEntity<Void> {
        if (!rateLimitService.checkLimit(userId)) {
            return ResponseEntity.status(429).header(RETRY_AFTER_HEADER, RETRY_AFTER_SECONDS).build()
        }
        return if (service.delete(id, userId)) ResponseEntity.noContent().build()
        else ResponseEntity.notFound().build()
    }
}
