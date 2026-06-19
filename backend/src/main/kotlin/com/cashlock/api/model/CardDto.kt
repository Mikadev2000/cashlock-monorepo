package com.cashlock.api.model

import java.math.BigDecimal
import java.util.UUID

data class CardDto(
    val id: UUID,
    val userId: UUID,
    val name: String,
    val type: String?,
    val lastFour: String?,
    val color: String?,
    val isDefault: Boolean,
    val value: BigDecimal,
    val isArchived: Boolean,
    val accountId: UUID?,
    val accountName: String?,
)

data class CreateCardDto(
    val name: String,
    val type: String?,
    val lastFour: String?,
    val color: String?,
    val isDefault: Boolean = false,
    val value: BigDecimal = BigDecimal.ZERO,
    val accountId: UUID? = null,
)

data class UpdateCardDto(
    val name: String,
    val type: String?,
    val lastFour: String?,
    val color: String?,
    val isDefault: Boolean,
    val value: BigDecimal,
    val accountId: UUID? = null,
)

fun Card.toDto(accountName: String? = null) = CardDto(
    id          = id,
    userId      = userId,
    name        = name,
    type        = type,
    lastFour    = lastFour,
    color       = color,
    isDefault   = isDefault,
    value       = value,
    isArchived  = isArchived,
    accountId   = accountId,
    accountName = accountName,
)

fun CreateCardDto.toEntity(userId: UUID) = Card(
    userId    = userId,
    name      = name,
    type      = type,
    lastFour  = lastFour,
    color     = color,
    isDefault = isDefault,
    value     = value,
    accountId = accountId,
)
