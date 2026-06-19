package com.cashlock.api.controller

import com.cashlock.api.model.AccountDto
import com.cashlock.api.model.CreateAccountDto
import com.cashlock.api.model.UpdateAccountDto
import com.cashlock.api.service.AccountService
import com.cashlock.api.service.RateLimitService
import org.springframework.http.ResponseEntity
import org.springframework.security.core.annotation.AuthenticationPrincipal
import org.springframework.web.bind.annotation.DeleteMapping
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.PutMapping
import org.springframework.web.bind.annotation.RequestBody
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RestController
import java.util.UUID

@RestController
@RequestMapping("/api/v1/accounts")
class AccountController(
    private val service: AccountService,
    private val rateLimitService: RateLimitService,
) {

    companion object {
        private const val RETRY_AFTER_HEADER = "Retry-After"
        private const val RETRY_AFTER_SECONDS = "60"
    }

    @GetMapping
    fun list(@AuthenticationPrincipal userId: UUID): ResponseEntity<List<AccountDto>> {
        if (!rateLimitService.checkLimit(userId)) return tooMany()
        return ResponseEntity.ok(service.list(userId))
    }

    @PostMapping
    fun create(
        @AuthenticationPrincipal userId: UUID,
        @RequestBody dto: CreateAccountDto,
    ): ResponseEntity<AccountDto> {
        if (!rateLimitService.checkLimit(userId)) return tooMany()
        return ResponseEntity.ok(service.create(dto, userId))
    }

    @PutMapping("/{id}")
    fun update(
        @AuthenticationPrincipal userId: UUID,
        @PathVariable id: UUID,
        @RequestBody dto: UpdateAccountDto,
    ): ResponseEntity<AccountDto> {
        if (!rateLimitService.checkLimit(userId)) return tooMany()
        val updated = service.update(id, dto, userId) ?: return ResponseEntity.notFound().build()
        return ResponseEntity.ok(updated)
    }

    @DeleteMapping("/{id}")
    fun archive(
        @AuthenticationPrincipal userId: UUID,
        @PathVariable id: UUID,
    ): ResponseEntity<Void> {
        if (!rateLimitService.checkLimit(userId)) return tooMany()
        return if (service.archive(id, userId)) ResponseEntity.noContent().build()
        else ResponseEntity.notFound().build()
    }

    private fun <T : Any> tooMany(): ResponseEntity<T> =
        ResponseEntity.status(429).header(RETRY_AFTER_HEADER, RETRY_AFTER_SECONDS).build()
}
