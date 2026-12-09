package com.cashlock.api.model

import jakarta.validation.Valid
import jakarta.validation.constraints.PositiveOrZero
import jakarta.validation.constraints.Size
import java.math.BigDecimal
import java.util.UUID

data class ForecastBillDto(
    val id: UUID,
    val name: String,
    val amount: BigDecimal,
    val categoryId: UUID? = null,
    val subcategoryId: UUID? = null,
    val brandId: UUID? = null,
)

data class ForecastIncomeDto(
    val id: UUID,
    val name: String,
    val amount: BigDecimal,
)

data class ForecastDto(
    val baseIncome: BigDecimal,
    val additionalIncome: BigDecimal,
    val incomes: List<ForecastIncomeDto> = emptyList(),
    val bills: List<ForecastBillDto>,
)

data class UpdateForecastIncomeDto(
    val id: UUID,
    @field:Size(max = 100) val name: String = "",
    @field:PositiveOrZero val amount: BigDecimal = BigDecimal.ZERO,
)

data class UpdateForecastBillDto(
    val id: UUID,
    @field:Size(max = 100) val name: String = "",
    @field:PositiveOrZero val amount: BigDecimal = BigDecimal.ZERO,
    val categoryId: UUID? = null,
    val subcategoryId: UUID? = null,
    val brandId: UUID? = null,
)

/** Most recent matching expense for a linked bill; [lastDate] is null when none exists yet. */
data class BillActivityDto(
    val billId: UUID,
    val lastDate: java.time.LocalDate?,
)

data class UpdateForecastDto(
    @field:PositiveOrZero val baseIncome: BigDecimal = BigDecimal.ZERO,
    @field:PositiveOrZero val additionalIncome: BigDecimal = BigDecimal.ZERO,
    @field:Valid @field:Size(max = 50) val incomes: List<UpdateForecastIncomeDto> = emptyList(),
    @field:Valid @field:Size(max = 100) val bills: List<UpdateForecastBillDto> = emptyList(),
)

fun ForecastBill.toDto() = ForecastBillDto(
    id = id, name = name, amount = amount,
    categoryId = categoryId, subcategoryId = subcategoryId, brandId = brandId,
)

fun ForecastIncome.toDto() = ForecastIncomeDto(id = id, name = name, amount = amount)

fun Forecast.toDto(bills: List<ForecastBill>, incomes: List<ForecastIncome> = emptyList()) = ForecastDto(
    baseIncome = baseIncome,
    additionalIncome = additionalIncome,
    incomes = incomes.map { it.toDto() },
    bills = bills.map { it.toDto() },
)
