package com.cashlock.api.service

import com.cashlock.api.model.TransactionType
import com.cashlock.api.model.analytics.GroupSumDto
import org.springframework.stereotype.Component
import tools.jackson.databind.json.JsonMapper
import java.math.BigDecimal
import java.time.DayOfWeek
import java.time.LocalDate
import java.time.YearMonth
import java.time.format.TextStyle
import java.time.temporal.TemporalAdjusters
import java.util.Locale
import java.util.UUID

/**
 * Builds the spending summary the model answers from.
 *
 * Only aggregates leave the backend: totals per period, category, brand and day.
 * No transaction descriptions, locations, card or account details are included.
 */
@Component
class AiContextBuilder(
    private val analytics: AnalyticsService,
    private val settings: UserSettingsService,
    private val mapper: JsonMapper,
) {

    companion object {
        const val TOP_BRANDS = 15
        const val TREND_MONTHS = 6L
        private const val UNCATEGORISED = "Uncategorised"
        private const val NO_BRAND = "No brand"
    }

    fun build(userId: UUID, today: LocalDate): String {
        val weekStart = today.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY))
        val lastWeekStart = weekStart.minusWeeks(1)
        val lastWeekEnd = weekStart.minusDays(1)
        val periods = settings.periodsFor(userId)
        val thisMonth = periods.keyFor(today)
        val lastMonth = thisMonth.minusMonths(1)

        val summary = linkedMapOf<String, Any>(
            "today" to today.toString(),
            "todayDayOfWeek" to today.dayOfWeek.getDisplayName(TextStyle.FULL, Locale.UK),
            "currency" to "GBP",
            "monthStartDay" to periods.startDay,
            "thisWeek" to week(userId, weekStart, today),
            "lastWeek" to week(userId, lastWeekStart, lastWeekEnd),
            "thisMonth" to month(userId, periods.start(thisMonth), today, thisMonth),
            "lastMonth" to month(userId, periods.start(lastMonth), periods.end(lastMonth), lastMonth),
            "monthlyTrend" to monthlyTrend(userId, periods, thisMonth, today),
        )
        return mapper.writeValueAsString(summary)
    }

    private fun week(userId: UUID, from: LocalDate, to: LocalDate) = linkedMapOf(
        "from" to from.toString(),
        "to" to to.toString(),
        "expenseTotal" to total(userId, from, to, TransactionType.EXPENSE),
        "incomeTotal" to total(userId, from, to, TransactionType.INCOME),
        "expenseByCategory" to groups(userId, from, to, GroupBy.CATEGORY, null, UNCATEGORISED),
        "expenseByDay" to analytics.spendingByDay(userId, from, to, TransactionType.EXPENSE, null)
            .associate { it.date.toString() to it.total },
    )

    private fun month(userId: UUID, from: LocalDate, to: LocalDate, ym: YearMonth) = linkedMapOf(
        "month" to ym.toString(),
        "from" to from.toString(),
        "to" to to.toString(),
        "expenseTotal" to total(userId, from, to, TransactionType.EXPENSE),
        "incomeTotal" to total(userId, from, to, TransactionType.INCOME),
        "expenseByCategory" to groups(userId, from, to, GroupBy.CATEGORY, null, UNCATEGORISED),
        "topBrandsByExpense" to groups(userId, from, to, GroupBy.BRAND, TOP_BRANDS, NO_BRAND),
    )

    /**
     * Expense and income per month for the last [TREND_MONTHS] months, oldest first.
     * Months follow the user's month start day, so each entry carries its real dates.
     */
    private fun monthlyTrend(userId: UUID, periods: PayPeriods, thisMonth: YearMonth, today: LocalDate) =
        (TREND_MONTHS - 1 downTo 0).map { back ->
            val ym = thisMonth.minusMonths(back)
            val from = periods.start(ym)
            val to = if (back == 0L) today else periods.end(ym)
            linkedMapOf(
                "month" to ym.toString(),
                "from" to from.toString(),
                "to" to to.toString(),
                "expenseTotal" to total(userId, from, to, TransactionType.EXPENSE),
                "incomeTotal" to total(userId, from, to, TransactionType.INCOME),
            )
        }

    private fun total(userId: UUID, from: LocalDate, to: LocalDate, type: TransactionType): BigDecimal =
        analytics.totals(userId, from, to, type, null).total

    private fun groups(
        userId: UUID, from: LocalDate, to: LocalDate,
        groupBy: GroupBy, limit: Int?, fallbackName: String,
    ): Map<String, BigDecimal> =
        analytics.groupSums(userId, from, to, TransactionType.EXPENSE, null, groupBy, limit)
            .fold(linkedMapOf()) { acc, g: GroupSumDto ->
                val name = g.name ?: fallbackName
                acc[name] = (acc[name] ?: BigDecimal.ZERO) + g.total
                acc
            }
}
