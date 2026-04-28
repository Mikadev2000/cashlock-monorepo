package com.cashlock.api.controller

import com.cashlock.api.model.CreateTransactionDto
import com.cashlock.api.model.TransactionDto
import com.cashlock.api.model.UpdateTransactionDto
import com.cashlock.api.service.RateLimitService
import com.cashlock.api.service.TransactionService
import jakarta.validation.Valid
import org.springframework.data.domain.Page
import org.springframework.format.annotation.DateTimeFormat
import org.springframework.http.ResponseEntity
import org.springframework.security.core.annotation.AuthenticationPrincipal
import org.springframework.web.bind.annotation.*
import java.time.LocalDate
import java.util.UUID

@RestController
@RequestMapping("/api/v1/transactions")
class TransactionController(
    private val service: TransactionService,
    private val rateLimitService: RateLimitService
) {

    companion object {
        private const val RETRY_AFTER_HEADER = "Retry-After"
        private const val RETRY_AFTER_SECONDS = "60"
        private const val MAX_PAGE_SIZE = 200
        private const val DEFAULT_PAGE_SIZE = 50
    }

    @GetMapping
    fun list(
        @AuthenticationPrincipal userId: UUID,
        @RequestParam(defaultValue = "0") page: Int,
        @RequestParam(defaultValue = "$DEFAULT_PAGE_SIZE") size: Int,
        @RequestParam(required = false)
        @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) from: LocalDate?,
        @RequestParam(required = false)
        @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) to: LocalDate?,
    ): ResponseEntity<Page<TransactionDto>> {
        if (!rateLimitService.checkLimit(userId)) {
            return ResponseEntity.status(429).header(RETRY_AFTER_HEADER, RETRY_AFTER_SECONDS).build()
        }
        if (from != null && to != null && from.isAfter(to)) {
            return ResponseEntity.badRequest().build()
        }
        val cappedSize = size.coerceAtMost(MAX_PAGE_SIZE).coerceAtLeast(1)
        val result = if (from != null && to != null) {
            service.findByUser(userId, from, to, page, cappedSize)
        } else {
            service.findByUser(userId, page, cappedSize)
        }
        return ResponseEntity.ok(result)
    }

    @PostMapping
    fun create(
        @AuthenticationPrincipal userId: UUID,
        @Valid @RequestBody dto: CreateTransactionDto
    ): ResponseEntity<TransactionDto> {
        if (!rateLimitService.checkLimit(userId)) {
            return ResponseEntity.status(429).header(RETRY_AFTER_HEADER, RETRY_AFTER_SECONDS).build()
        }
        return ResponseEntity.status(201).body(service.create(dto, userId))
    }

    @PutMapping("/{id}")
    fun update(
        @AuthenticationPrincipal userId: UUID,
        @PathVariable id: UUID,
        @Valid @RequestBody dto: UpdateTransactionDto
    ): ResponseEntity<TransactionDto> {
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
