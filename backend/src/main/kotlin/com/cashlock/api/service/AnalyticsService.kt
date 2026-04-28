package com.cashlock.api.service

import com.cashlock.api.model.TransactionType
import com.cashlock.api.model.analytics.DaySumDto
import com.cashlock.api.model.analytics.GroupSumDto
import com.cashlock.api.model.analytics.MonthStatsDto
import com.cashlock.api.model.analytics.TotalsDto
import com.cashlock.api.repository.BrandRepository
import com.cashlock.api.repository.CategoryRepository
import com.cashlock.api.repository.SubcategoryRepository
import com.cashlock.api.repository.TransactionRepository
import org.springframework.data.domain.PageRequest
import org.springframework.stereotype.Service
import java.time.LocalDate
import java.time.YearMonth
import java.util.UUID

enum class GroupBy { CATEGORY, SUBCATEGORY, BRAND }

@Service
class AnalyticsService(
    private val txRepo: TransactionRepository,
    private val categoryRepo: CategoryRepository,
    private val subcategoryRepo: SubcategoryRepository,
    private val brandRepo: BrandRepository,
) {

    companion object {
        const val MAX_RANGE_DAYS = 366L
    }

    fun spendingByDay(
        userId: UUID, from: LocalDate, to: LocalDate,
        type: TransactionType, cardId: UUID?
    ): List<DaySumDto> {
        validateRange(from, to)
        return txRepo.sumByDayForPeriod(userId, from, to, type, cardId)
            .map { DaySumDto(it.date, it.total) }
    }

    fun totals(
        userId: UUID, from: LocalDate, to: LocalDate,
        type: TransactionType, cardId: UUID?
    ): TotalsDto {
        validateRange(from, to)
        return TotalsDto(txRepo.sumForPeriod(userId, from, to, type, cardId))
    }

    fun groupSums(
        userId: UUID, from: LocalDate, to: LocalDate,
        type: TransactionType, cardId: UUID?, groupBy: GroupBy, limit: Int?,
    ): List<GroupSumDto> {
        validateRange(from, to)
        val rows = when (groupBy) {
            GroupBy.CATEGORY    -> txRepo.sumByCategoryForPeriod(userId, from, to, type, cardId)
            GroupBy.SUBCATEGORY -> txRepo.sumBySubcategoryForPeriod(userId, from, to, type, cardId)
            GroupBy.BRAND       -> txRepo.sumByBrandForPeriod(userId, from, to, type, cardId)
        }

        val ids = rows.mapNotNull { it.id }.toSet()
        val names: Map<UUID, String> = if (ids.isEmpty()) emptyMap() else when (groupBy) {
            GroupBy.CATEGORY    -> categoryRepo.findAllById(ids).associate { it.id to it.name }
            GroupBy.SUBCATEGORY -> subcategoryRepo.findAllById(ids).associate { it.id to it.name }
            GroupBy.BRAND       -> brandRepo.findAllById(ids).associate { it.id to it.name }
        }

        val mapped = rows
            .map { GroupSumDto(id = it.id, name = it.id?.let { id -> names[id] }, total = it.total) }
            .sortedByDescending { it.total }

        return if (limit != null && limit > 0) mapped.take(limit) else mapped
    }

    fun monthStats(
        userId: UUID, year: Int, month: Int,
        type: TransactionType, cardId: UUID?,
    ): MonthStatsDto {
        val ym = YearMonth.of(year, month)
        val monthStart = ym.atDay(1)
        val monthEnd   = ym.atEndOfMonth()
        val today      = LocalDate.now()
        val isCurrentMonth = ym == YearMonth.from(today)
        val cutoffDay  = if (isCurrentMonth) today else monthEnd

        val total = txRepo.sumForPeriod(userId, monthStart, cutoffDay, type, cardId)

        val prevYm = ym.minusMonths(1)
        val prevMonthTotal = txRepo.sumForPeriod(
            userId, prevYm.atDay(1), prevYm.atEndOfMonth(), type, cardId
        )

        val yearStart = LocalDate.of(year, 1, 1)
        val yearTotal = txRepo.sumForPeriod(userId, yearStart, cutoffDay, type, cardId)

        val prevYearStart = LocalDate.of(year - 1, 1, 1)
        val prevYearCutoff = cutoffDay.minusYears(1)
        val prevYearSamePeriodTotal = txRepo.sumForPeriod(
            userId, prevYearStart, prevYearCutoff, type, cardId
        )

        val biggest = txRepo.findTopByAmountForPeriod(
            userId, monthStart, cutoffDay, type, cardId, PageRequest.of(0, 1)
        ).firstOrNull()

        val biggestLabel = biggest?.let { tx ->
            tx.brandId?.let { brandRepo.findById(it).orElse(null)?.name }
                ?: tx.description
        }

        return MonthStatsDto(
            total                   = total,
            prevMonthTotal          = prevMonthTotal,
            yearTotal               = yearTotal,
            prevYearSamePeriodTotal = prevYearSamePeriodTotal,
            biggestAmount           = biggest?.amount,
            biggestLabel            = biggestLabel,
        )
    }

    private fun validateRange(from: LocalDate, to: LocalDate) {
        require(!from.isAfter(to)) { "from must be on or before to" }
        require(java.time.temporal.ChronoUnit.DAYS.between(from, to) <= MAX_RANGE_DAYS) {
            "date range cannot exceed $MAX_RANGE_DAYS days"
        }
    }
}
