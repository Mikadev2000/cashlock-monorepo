package com.cashlock.api.model

import java.math.BigDecimal
import java.math.RoundingMode
import java.time.LocalDate
import java.util.UUID

data class AccountBudgetDto(
    val id: UUID,
    val accountId: UUID,
    val accountName: String,
    val accountType: AccountType,
    val amount: BigDecimal,
    val budgetType: AccountBudgetType,
    val period: AccountBudgetPeriod,
    val startDate: LocalDate,
    val progress: BigDecimal,
    val remaining: BigDecimal,
    val percentUsed: Int,
)

data class CreateAccountBudgetDto(
    val accountId: UUID,
    val amount: BigDecimal,
    val budgetType: AccountBudgetType,
    val period: AccountBudgetPeriod = AccountBudgetPeriod.MONTHLY,
)

data class UpdateAccountBudgetDto(
    val amount: BigDecimal,
    val budgetType: AccountBudgetType,
    val period: AccountBudgetPeriod,
)

fun AccountBudget.toDto(
    account: Account,
    progress: BigDecimal,
): AccountBudgetDto {
    val remaining = amount - progress
    val percentUsed = if (amount > BigDecimal.ZERO)
        ((progress * BigDecimal(100)) / amount)
            .setScale(0, RoundingMode.HALF_UP)
            .toInt()
            .coerceIn(0, 999)
    else if (progress > BigDecimal.ZERO) 999 else 0

    return AccountBudgetDto(
        id          = id,
        accountId   = account.id,
        accountName = account.name,
        accountType = account.type,
        amount      = amount,
        budgetType  = budgetType,
        period      = period,
        startDate   = startDate,
        progress    = progress,
        remaining   = remaining,
        percentUsed = percentUsed,
    )
}
