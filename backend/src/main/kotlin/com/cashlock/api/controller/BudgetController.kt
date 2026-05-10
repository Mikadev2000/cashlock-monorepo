package com.cashlock.api.controller

import com.cashlock.api.model.BudgetDto
import com.cashlock.api.model.CreateBudgetDto
import com.cashlock.api.model.UpdateBudgetDto
import com.cashlock.api.service.BudgetService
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
import org.springframework.web.bind.annotation.RequestParam
import org.springframework.web.bind.annotation.RestController
import java.util.UUID

@RestController
@RequestMapping("/api/v1/budgets")
class BudgetController(
    private val service: BudgetService,
    private val rateLimitService: RateLimitService,
) {

    companion object {
        private const val RETRY_AFTER_HEADER = "Retry-After"
        private const val RETRY_AFTER_SECONDS = "60"
    }

    @GetMapping
    fun list(
        @AuthenticationPrincipal userId: UUID,
        @RequestParam year: Int,
        @RequestParam month: Int,
    ): ResponseEntity<List<BudgetDto>> {
        if (!rateLimitService.checkLimit(userId)) return tooMany()
        return ResponseEntity.ok(service.listForMonth(userId, year, month))
    }

    @GetMapping("/status")
    fun status(
        @AuthenticationPrincipal userId: UUID,
        @RequestParam(required = false) categoryId: UUID?,
        @RequestParam(required = false) subcategoryId: UUID?,
        @RequestParam year: Int,
        @RequestParam month: Int,
    ): ResponseEntity<BudgetDto> {
        if (!rateLimitService.checkLimit(userId)) return tooMany()
        if (categoryId == null && subcategoryId == null) return ResponseEntity.badRequest().build()
        val dto = service.statusForTarget(userId, categoryId, subcategoryId, year, month)
            ?: return ResponseEntity.notFound().build()
        return ResponseEntity.ok(dto)
    }

    @PostMapping
    fun create(
        @AuthenticationPrincipal userId: UUID,
        @RequestBody dto: CreateBudgetDto,
    ): ResponseEntity<BudgetDto> {
        if (!rateLimitService.checkLimit(userId)) return tooMany()
        val created = service.create(dto, userId)
            ?: return ResponseEntity.status(409).build()
        return ResponseEntity.ok(created)
    }

    @PutMapping("/{id}")
    fun update(
        @AuthenticationPrincipal userId: UUID,
        @PathVariable id: UUID,
        @RequestBody dto: UpdateBudgetDto,
    ): ResponseEntity<BudgetDto> {
        if (!rateLimitService.checkLimit(userId)) return tooMany()
        val updated = service.update(id, dto, userId)
            ?: return ResponseEntity.notFound().build()
        return ResponseEntity.ok(updated)
    }

    @DeleteMapping("/{id}")
    fun delete(
        @AuthenticationPrincipal userId: UUID,
        @PathVariable id: UUID,
    ): ResponseEntity<Void> {
        if (!rateLimitService.checkLimit(userId)) return tooMany()
        return if (service.delete(id, userId)) ResponseEntity.noContent().build()
        else ResponseEntity.notFound().build()
    }

    private fun <T : Any> tooMany(): ResponseEntity<T> =
        ResponseEntity.status(429).header(RETRY_AFTER_HEADER, RETRY_AFTER_SECONDS).build()
}
