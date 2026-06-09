package com.cashlock.api.model

import java.math.BigDecimal
import java.time.Instant
import java.util.UUID

data class AccountDto(
    val id: UUID,
    val name: String,
    val type: AccountType,
    val institution: String?,
    val initialBalance: BigDecimal,
    val currency: String,
    val isDefault: Boolean,
    val isArchived: Boolean,
    val currentBalance: BigDecimal,
    val createdAt: Instant,
)

data class CreateAccountDto(
    val name: String,
    val type: AccountType,
    val institution: String?,
    val initialBalance: BigDecimal = BigDecimal.ZERO,
    val currency: String = "GBP",
    val isDefault: Boolean = false,
)

data class UpdateAccountDto(
    val name: String,
    val type: AccountType,
    val institution: String?,
    val initialBalance: BigDecimal,
    val currency: String,
    val isDefault: Boolean,
)

fun Account.toDto(currentBalance: BigDecimal) = AccountDto(
    id             = id,
    name           = name,
    type           = type,
    institution    = institution,
    initialBalance = initialBalance,
    currency       = currency,
    isDefault      = isDefault,
    isArchived     = isArchived,
    currentBalance = currentBalance,
    createdAt      = createdAt,
)
