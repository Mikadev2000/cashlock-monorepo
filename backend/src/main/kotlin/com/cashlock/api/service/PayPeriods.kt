package com.cashlock.api.service

import java.time.LocalDate
import java.time.YearMonth

/**
 * Budgeting periods that start on a chosen day of the month (the user's payday).
 *
 * A period is keyed by the [YearMonth] it starts in: with startDay 15, key 2026-11 covers
 * 15 Nov – 14 Dec. A start day past the end of a shorter month falls on its last day.
 * With startDay 1 every period is exactly a calendar month.
 *
 * The frontend mirrors these rules in `src/lib/periods.ts`; keep the two in step.
 */
class PayPeriods(val startDay: Int = 1) {

    init {
        require(startDay in 1..31) { "startDay must be between 1 and 31" }
    }

    fun start(key: YearMonth): LocalDate = key.atDay(minOf(startDay, key.lengthOfMonth()))

    fun end(key: YearMonth): LocalDate = start(key.plusMonths(1)).minusDays(1)

    /** The key of the period that contains [date]. */
    fun keyFor(date: LocalDate): YearMonth {
        val ym = YearMonth.from(date)
        return if (date < start(ym)) ym.minusMonths(1) else ym
    }

    /** First day of the year's first period (the January period). */
    fun yearStart(year: Int): LocalDate = start(YearMonth.of(year, 1))

    companion object {
        val CALENDAR = PayPeriods(1)
    }
}
