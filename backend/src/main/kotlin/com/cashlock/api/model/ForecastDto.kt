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
)

data class ForecastDto(
    val baseIncome: BigDecimal,
    val additionalIncome: BigDecimal,
    val bills: List<ForecastBillDto>,
)

data class UpdateForecastBillDto(
    val id: UUID,
    @field:Size(max = 100) val name: String = "",
    @field:PositiveOrZero val amount: BigDecimal = BigDecimal.ZERO,
)

data class UpdateForecastDto(
    @field:PositiveOrZero val baseIncome: BigDecimal = BigDecimal.ZERO,
    @field:PositiveOrZero val additionalIncome: BigDecimal = BigDecimal.ZERO,
    @field:Valid @field:Size(max = 100) val bills: List<UpdateForecastBillDto> = emptyList(),
)

fun ForecastBill.toDto() = ForecastBillDto(id = id, name = name, amount = amount)

fun Forecast.toDto(bills: List<ForecastBill>) = ForecastDto(
    baseIncome = baseIncome,
    additionalIncome = additionalIncome,
    bills = bills.map { it.toDto() },
)
