package com.cashlock.api.service

import com.cashlock.api.model.TransactionType
import com.cashlock.api.model.analytics.BalancePointDto
import com.cashlock.api.model.analytics.DaySumDto
import com.cashlock.api.model.analytics.GroupSumDto
import com.cashlock.api.model.analytics.InsightsDto
import com.cashlock.api.model.analytics.MonthStatsDto
import com.cashlock.api.model.analytics.SavingsRateDto
import com.cashlock.api.model.analytics.TotalsDto
import com.cashlock.api.model.analytics.YearSumDto
import com.cashlock.api.repository.AccountRepository
import com.cashlock.api.repository.BrandRepository
import com.cashlock.api.repository.CardRepository
import com.cashlock.api.repository.CategoryRepository
import com.cashlock.api.repository.SubcategoryRepository
import com.cashlock.api.repository.TransactionRepository
import org.springframework.data.domain.PageRequest
import org.springframework.stereotype.Service
import java.math.BigDecimal
import java.math.RoundingMode
import java.time.LocalDate
import java.time.YearMonth
import java.util.UUID

enum class GroupBy { CATEGORY, SUBCATEGORY, BRAND, CARD }

@Service
class AnalyticsService(
    private val txRepo: TransactionRepository,
    private val categoryRepo: CategoryRepository,
    private val subcategoryRepo: SubcategoryRepository,
    private val brandRepo: BrandRepository,
    private val accountRepo: AccountRepository,
    private val cardRepo: CardRepository,
    private val settings: UserSettingsService,
) {

    companion object {
        const val MAX_RANGE_DAYS = 366L
        private val SAVINGS_TYPES = AccountService.SAVINGS_TYPES
    }

    fun spendingByDay(
        userId: UUID, from: LocalDate, to: LocalDate,
        type: TransactionType, cardId: UUID?, accountId: UUID? = null,
    ): List<DaySumDto> {
        validateRange(from, to)
        return txRepo.sumByDayForPeriod(userId, from, to, type, cardId, accountId)
            .map { DaySumDto(it.date, it.total) }
    }

    fun totals(
        userId: UUID, from: LocalDate, to: LocalDate,
        type: TransactionType, cardId: UUID?, accountId: UUID? = null,
    ): TotalsDto {
        validateRange(from, to)
        return TotalsDto(txRepo.sumForPeriod(userId, from, to, type, cardId, accountId))
    }

    fun groupSums(
        userId: UUID, from: LocalDate, to: LocalDate,
        type: TransactionType, cardId: UUID?, groupBy: GroupBy, limit: Int?,
        accountId: UUID? = null,
    ): List<GroupSumDto> {
        validateRange(from, to)
        return buildGroupSums(userId, from, to, type, cardId, groupBy, limit, accountId)
    }

    private fun buildGroupSums(
        userId: UUID, from: LocalDate, to: LocalDate,
        type: TransactionType, cardId: UUID?, groupBy: GroupBy, limit: Int?,
        accountId: UUID? = null,
    ): List<GroupSumDto> {
        val rows = when (groupBy) {
            GroupBy.CATEGORY    -> txRepo.sumByCategoryForPeriod(userId, from, to, type, cardId, accountId)
            GroupBy.SUBCATEGORY -> txRepo.sumBySubcategoryForPeriod(userId, from, to, type, cardId, accountId)
            GroupBy.BRAND       -> txRepo.sumByBrandForPeriod(userId, from, to, type, cardId, accountId)
            GroupBy.CARD        -> txRepo.sumByCardForPeriod(userId, from, to, type, cardId, accountId)
        }

        val ids = rows.mapNotNull { it.id }.toSet()
        val names: Map<UUID, String> = if (ids.isEmpty()) emptyMap() else when (groupBy) {
            GroupBy.CATEGORY    -> categoryRepo.findAllById(ids).associate { it.id to it.name }
            GroupBy.SUBCATEGORY -> subcategoryRepo.findAllById(ids).associate { it.id to it.name }
            GroupBy.BRAND       -> brandRepo.findAllById(ids).associate { it.id to it.name }
            GroupBy.CARD        -> cardRepo.findAllById(ids).associate { it.id to it.name }
        }

        val mapped = rows
            .map { GroupSumDto(id = it.id, name = it.id?.let { id -> names[id] }, total = it.total) }
            .sortedByDescending { it.total }

        return if (limit != null && limit > 0) mapped.take(limit) else mapped
    }

    fun insights(userId: UUID, cardId: UUID?, accountId: UUID? = null): InsightsDto {
        val from = LocalDate.of(1970, 1, 1)
        val to = LocalDate.now()

        val totalIncome  = txRepo.sumForPeriod(userId, from, to, TransactionType.INCOME, cardId, accountId)
        val totalExpense = txRepo.sumForPeriod(userId, from, to, TransactionType.EXPENSE, cardId, accountId)

        val topCategories = buildGroupSums(userId, from, to, TransactionType.EXPENSE, cardId, GroupBy.CATEGORY, 5, accountId)
        val topBrands      = buildGroupSums(userId, from, to, TransactionType.EXPENSE, cardId, GroupBy.BRAND, 5, accountId)

        val yearlyTrend = txRepo.sumByYearForPeriod(userId, from, to, TransactionType.EXPENSE, cardId, accountId)
            .map { YearSumDto(it.year, it.total) }

        return InsightsDto(
            totalIncome   = totalIncome,
            totalExpense  = totalExpense,
            net           = totalIncome - totalExpense,
            topCategories = topCategories,
            topBrands     = topBrands,
            yearlyTrend   = yearlyTrend,
        )
    }

    fun monthStats(
        userId: UUID, year: Int, month: Int,
        type: TransactionType, cardId: UUID?, accountId: UUID? = null,
    ): MonthStatsDto {
        val periods    = settings.periodsFor(userId)
        val ym = YearMonth.of(year, month)
        val monthStart = periods.start(ym)
        val monthEnd   = periods.end(ym)
        val today      = LocalDate.now()
        val isCurrentMonth = ym == periods.keyFor(today)
        val cutoffDay  = if (isCurrentMonth) today else monthEnd

        val total = txRepo.sumForPeriod(userId, monthStart, cutoffDay, type, cardId, accountId)

        val prevYm = ym.minusMonths(1)
        val prevMonthTotal = txRepo.sumForPeriod(
            userId, periods.start(prevYm), periods.end(prevYm), type, cardId, accountId
        )

        val yearStart = periods.yearStart(year)
        val yearTotal = txRepo.sumForPeriod(userId, yearStart, cutoffDay, type, cardId, accountId)

        val prevYearStart = periods.yearStart(year - 1)
        val prevYearCutoff = cutoffDay.minusYears(1)
        val prevYearSamePeriodTotal = txRepo.sumForPeriod(
            userId, prevYearStart, prevYearCutoff, type, cardId, accountId
        )

        val biggest = txRepo.findTopByAmountForPeriod(
            userId, monthStart, cutoffDay, type, cardId, PageRequest.of(0, 1), accountId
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

    fun savingsRate(userId: UUID, year: Int, month: Int): SavingsRateDto {
        val periods = settings.periodsFor(userId)
        val ym = YearMonth.of(year, month)
        val from = periods.start(ym)
        val to = periods.end(ym)

        val incomeTotal = txRepo.sumForPeriod(userId, from, to, TransactionType.INCOME, null)

        val savingsAccountIds = accountRepo.findByUserIdAndIsArchivedFalse(userId)
            .filter { it.type in SAVINGS_TYPES }
            .map { it.id }

        val savingsTotal = if (savingsAccountIds.isEmpty()) BigDecimal.ZERO
        else txRepo.sumBySavingsAccountsForPeriod(
            userId, savingsAccountIds, from, to, TransactionType.INCOME
        )

        val rate = if (incomeTotal > BigDecimal.ZERO)
            ((savingsTotal * BigDecimal(100)) / incomeTotal)
                .setScale(0, RoundingMode.HALF_UP)
                .toInt()
                .coerceIn(0, 100)
        else 0

        return SavingsRateDto(incomeTotal, savingsTotal, rate)
    }

    fun accountBalanceHistory(userId: UUID, accountId: UUID, from: LocalDate, to: LocalDate): List<BalancePointDto> {
        val account = accountRepo.findById(accountId).orElse(null) ?: return emptyList()
        if (account.userId != userId) return emptyList()

        val epoch = LocalDate.of(1970, 1, 1)
        val dayBefore = from.minusDays(1)

        val openingIncome  = txRepo.sumByAccountForPeriod(userId, accountId, epoch, dayBefore, TransactionType.INCOME)
        val openingExpense = txRepo.sumByAccountForPeriod(userId, accountId, epoch, dayBefore, TransactionType.EXPENSE)
        var runningBalance = account.initialBalance + openingIncome - openingExpense

        val incomeByDay  = txRepo.sumByAccountByDay(userId, accountId, from, to, TransactionType.INCOME)
            .associate { it.date to it.total }
        val expenseByDay = txRepo.sumByAccountByDay(userId, accountId, from, to, TransactionType.EXPENSE)
            .associate { it.date to it.total }

        val points = mutableListOf<BalancePointDto>()
        var cursor = from
        while (!cursor.isAfter(to)) {
            val income  = incomeByDay[cursor] ?: BigDecimal.ZERO
            val expense = expenseByDay[cursor] ?: BigDecimal.ZERO
            runningBalance += income - expense
            points += BalancePointDto(cursor, runningBalance)
            cursor = cursor.plusDays(1)
        }
        return points
    }

    private fun validateRange(from: LocalDate, to: LocalDate) {
        require(!from.isAfter(to)) { "from must be on or before to" }
        require(java.time.temporal.ChronoUnit.DAYS.between(from, to) <= MAX_RANGE_DAYS) {
            "date range cannot exceed $MAX_RANGE_DAYS days"
        }
    }
}
