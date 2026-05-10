package com.cashlock.api.model

import java.math.BigDecimal
import java.math.RoundingMode
import java.time.LocalDate
import java.util.UUID

data class BudgetDto(
    val id: UUID,
    val categoryId: UUID,
    val categoryName: String,
    val categoryColor: String?,
    val categoryIcon: String?,
    val subcategoryId: UUID?,
    val subcategoryName: String?,
    val amount: BigDecimal,
    val rollover: Boolean,
    val rolloverCap: BigDecimal?,
    val startDate: LocalDate,
    val effectiveAmount: BigDecimal,
    val spent: BigDecimal,
    val remaining: BigDecimal,
    val rolloverBalance: BigDecimal,
    val percentUsed: Int,
)

data class CreateBudgetDto(
    val categoryId: UUID?,
    val subcategoryId: UUID?,
    val amount: BigDecimal,
    val rollover: Boolean = true,
    val rolloverCap: BigDecimal?,
)

data class UpdateBudgetDto(
    val amount: BigDecimal,
    val rollover: Boolean,
    val rolloverCap: BigDecimal?,
)

fun Budget.toDto(
    category: Category,
    subcategory: Subcategory?,
    effectiveAmount: BigDecimal,
    spent: BigDecimal,
    rolloverBalance: BigDecimal,
): BudgetDto {
    val remaining = effectiveAmount - spent
    val percentUsed = if (effectiveAmount > BigDecimal.ZERO)
        ((spent * BigDecimal(100)) / effectiveAmount)
            .setScale(0, RoundingMode.HALF_UP)
            .toInt()
            .coerceIn(0, 999)
    else if (spent > BigDecimal.ZERO) 999 else 0

    return BudgetDto(
        id              = id,
        categoryId      = category.id,
        categoryName    = category.name,
        categoryColor   = category.color,
        categoryIcon    = category.icon,
        subcategoryId   = subcategory?.id,
        subcategoryName = subcategory?.name,
        amount          = amount,
        rollover        = rollover,
        rolloverCap     = rolloverCap,
        startDate       = startDate,
        effectiveAmount = effectiveAmount,
        spent           = spent,
        remaining       = remaining,
        rolloverBalance = rolloverBalance,
        percentUsed     = percentUsed,
    )
}
