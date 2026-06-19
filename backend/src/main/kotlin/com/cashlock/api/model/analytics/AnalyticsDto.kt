package com.cashlock.api.model.analytics

import java.math.BigDecimal
import java.time.LocalDate
import java.util.UUID

data class DaySumDto(
    val date: LocalDate,
    val total: BigDecimal,
)

data class GroupSumDto(
    val id: UUID?,
    val name: String?,
    val total: BigDecimal,
)

data class MonthStatsDto(
    val total: BigDecimal,
    val prevMonthTotal: BigDecimal,
    val yearTotal: BigDecimal,
    val prevYearSamePeriodTotal: BigDecimal,
    val biggestAmount: BigDecimal?,
    val biggestLabel: String?,
)

data class TotalsDto(
    val total: BigDecimal,
)

data class SavingsRateDto(
    val incomeTotal: BigDecimal,
    val savingsTotal: BigDecimal,
    val savingsRate: Int,
)

data class BalancePointDto(
    val date: LocalDate,
    val balance: BigDecimal,
)
