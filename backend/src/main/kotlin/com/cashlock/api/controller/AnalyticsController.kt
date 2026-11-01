package com.cashlock.api.controller

import com.cashlock.api.model.TransactionType
import com.cashlock.api.model.analytics.BalancePointDto
import com.cashlock.api.model.analytics.DaySumDto
import com.cashlock.api.model.analytics.GroupSumDto
import com.cashlock.api.model.analytics.InsightsDto
import com.cashlock.api.model.analytics.MonthStatsDto
import com.cashlock.api.model.analytics.SavingsRateDto
import com.cashlock.api.model.analytics.TotalsDto
import com.cashlock.api.service.AnalyticsService
import com.cashlock.api.service.GroupBy
import com.cashlock.api.service.RateLimitService
import org.springframework.format.annotation.DateTimeFormat
import org.springframework.http.ResponseEntity
import org.springframework.security.core.annotation.AuthenticationPrincipal
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RequestParam
import org.springframework.web.bind.annotation.RestController
import java.time.LocalDate
import java.util.UUID

@RestController
@RequestMapping("/api/v1/analytics")
class AnalyticsController(
    private val service: AnalyticsService,
    private val rateLimitService: RateLimitService,
) {

    companion object {
        private const val RETRY_AFTER_HEADER = "Retry-After"
        private const val RETRY_AFTER_SECONDS = "60"
    }

    @GetMapping("/totals")
    fun totals(
        @AuthenticationPrincipal userId: UUID,
        @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) from: LocalDate,
        @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) to: LocalDate,
        @RequestParam type: TransactionType,
        @RequestParam(required = false) cardId: UUID?,
        @RequestParam(required = false) accountId: UUID?,
    ): ResponseEntity<TotalsDto> {
        if (!rateLimitService.checkLimit(userId)) return tooMany()
        return ResponseEntity.ok(service.totals(userId, from, to, type, cardId, accountId))
    }

    @GetMapping("/spending-by-day")
    fun spendingByDay(
        @AuthenticationPrincipal userId: UUID,
        @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) from: LocalDate,
        @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) to: LocalDate,
        @RequestParam(defaultValue = "EXPENSE") type: TransactionType,
        @RequestParam(required = false) cardId: UUID?,
        @RequestParam(required = false) accountId: UUID?,
    ): ResponseEntity<List<DaySumDto>> {
        if (!rateLimitService.checkLimit(userId)) return tooMany()
        return ResponseEntity.ok(service.spendingByDay(userId, from, to, type, cardId, accountId))
    }

    @GetMapping("/spending-by-category")
    fun spendingByCategory(
        @AuthenticationPrincipal userId: UUID,
        @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) from: LocalDate,
        @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) to: LocalDate,
        @RequestParam(defaultValue = "EXPENSE") type: TransactionType,
        @RequestParam(required = false) cardId: UUID?,
        @RequestParam(required = false) accountId: UUID?,
    ): ResponseEntity<List<GroupSumDto>> {
        if (!rateLimitService.checkLimit(userId)) return tooMany()
        return ResponseEntity.ok(service.groupSums(userId, from, to, type, cardId, GroupBy.CATEGORY, null, accountId))
    }

    @GetMapping("/top-groups")
    fun topGroups(
        @AuthenticationPrincipal userId: UUID,
        @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) from: LocalDate,
        @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) to: LocalDate,
        @RequestParam groupBy: String,
        @RequestParam(defaultValue = "EXPENSE") type: TransactionType,
        @RequestParam(required = false) cardId: UUID?,
        @RequestParam(defaultValue = "10") limit: Int,
        @RequestParam(required = false) accountId: UUID?,
    ): ResponseEntity<List<GroupSumDto>> {
        if (!rateLimitService.checkLimit(userId)) return tooMany()
        val parsed = runCatching { GroupBy.valueOf(groupBy.uppercase()) }.getOrNull()
            ?: return ResponseEntity.badRequest().build()
        return ResponseEntity.ok(service.groupSums(userId, from, to, type, cardId, parsed, limit, accountId))
    }

    @GetMapping("/month-stats")
    fun monthStats(
        @AuthenticationPrincipal userId: UUID,
        @RequestParam year: Int,
        @RequestParam month: Int,
        @RequestParam(defaultValue = "EXPENSE") type: TransactionType,
        @RequestParam(required = false) cardId: UUID?,
        @RequestParam(required = false) accountId: UUID?,
    ): ResponseEntity<MonthStatsDto> {
        if (!rateLimitService.checkLimit(userId)) return tooMany()
        return ResponseEntity.ok(service.monthStats(userId, year, month, type, cardId, accountId))
    }

    @GetMapping("/savings-rate")
    fun savingsRate(
        @AuthenticationPrincipal userId: UUID,
        @RequestParam year: Int,
        @RequestParam month: Int,
    ): ResponseEntity<SavingsRateDto> {
        if (!rateLimitService.checkLimit(userId)) return tooMany()
        return ResponseEntity.ok(service.savingsRate(userId, year, month))
    }

    @GetMapping("/insights")
    fun insights(
        @AuthenticationPrincipal userId: UUID,
        @RequestParam(required = false) cardId: UUID?,
        @RequestParam(required = false) accountId: UUID?,
    ): ResponseEntity<InsightsDto> {
        if (!rateLimitService.checkLimit(userId)) return tooMany()
        return ResponseEntity.ok(service.insights(userId, cardId, accountId))
    }

    @GetMapping("/accounts/{accountId}/balance-history")
    fun accountBalanceHistory(
        @AuthenticationPrincipal userId: UUID,
        @PathVariable accountId: UUID,
        @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) from: LocalDate,
        @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) to: LocalDate,
    ): ResponseEntity<List<BalancePointDto>> {
        if (!rateLimitService.checkLimit(userId)) return tooMany()
        return ResponseEntity.ok(service.accountBalanceHistory(userId, accountId, from, to))
    }

    private fun <T : Any> tooMany(): ResponseEntity<T> =
        ResponseEntity.status(429).header(RETRY_AFTER_HEADER, RETRY_AFTER_SECONDS).build<T>()
}
