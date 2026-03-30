package com.cashlock.api.controller

import com.cashlock.api.model.CreateTransactionDto
import com.cashlock.api.model.TransactionDto
import com.cashlock.api.service.RateLimitService
import com.cashlock.api.service.TransactionService
import jakarta.validation.Valid
import org.springframework.data.domain.Page
import org.springframework.http.ResponseEntity
import org.springframework.security.core.annotation.AuthenticationPrincipal
import org.springframework.web.bind.annotation.*
import java.util.UUID

@RestController
@RequestMapping("/api/v1/transactions")
class TransactionController(
    private val service: TransactionService,
    private val rateLimitService: RateLimitService
) {

    @GetMapping
    fun list(
        @AuthenticationPrincipal userId: UUID,
        @RequestParam(defaultValue = "0") page: Int,
        @RequestParam(defaultValue = "20") size: Int
    ): ResponseEntity<Page<TransactionDto>> {
        if (!rateLimitService.checkLimit(userId)) {
            return ResponseEntity.status(429).header("Retry-After", "60").build()
        }
        return ResponseEntity.ok(service.findByUser(userId, page, size))
    }

    @PostMapping
    fun create(
        @AuthenticationPrincipal userId: UUID,
        @Valid @RequestBody dto: CreateTransactionDto
    ): ResponseEntity<TransactionDto> {
        if (!rateLimitService.checkLimit(userId)) {
            return ResponseEntity.status(429).header("Retry-After", "60").build()
        }
        return ResponseEntity.status(201).body(service.create(dto, userId))
    }
}
