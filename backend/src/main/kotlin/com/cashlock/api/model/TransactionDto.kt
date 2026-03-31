package com.cashlock.api.model

import jakarta.validation.constraints.NotNull
import java.math.BigDecimal
import java.time.Instant
import java.time.LocalDate
import java.util.UUID

data class TransactionDto(
    val id: UUID,
    val userId: UUID,
    val amount: BigDecimal,
    val categoryId: UUID?,
    val subcategoryId: UUID?,
    val cardId: UUID?,
    val toCardId: UUID?,
    val brandId: UUID?,
    val locationId: UUID?,
    val date: LocalDate,
    val description: String?,
    val type: TransactionType?,
    val currency: String,
    val clientUuid: UUID?,
    val createdAt: Instant,
)

data class CreateTransactionDto(
    @field:NotNull val amount: BigDecimal,
    val categoryId: UUID?,
    val subcategoryId: UUID?,
    val cardId: UUID?,
    val toCardId: UUID?,
    val brandId: UUID?,
    val locationId: UUID?,
    @field:NotNull val date: LocalDate,
    val description: String?,
    val type: TransactionType?,
    val currency: String = "GBP",
    val clientUuid: UUID?,
)

fun Transaction.toDto() = TransactionDto(
    id = id,
    userId = userId,
    amount = amount,
    categoryId = categoryId,
    subcategoryId = subcategoryId,
    cardId = cardId,
    toCardId = toCardId,
    brandId = brandId,
    locationId = locationId,
    date = date,
    description = description,
    type = type,
    currency = currency,
    clientUuid = clientUuid,
    createdAt = createdAt,
)

fun CreateTransactionDto.toEntity(userId: UUID) = Transaction(
    userId = userId,
    amount = amount,
    categoryId = categoryId,
    subcategoryId = subcategoryId,
    cardId = cardId,
    toCardId = toCardId,
    brandId = brandId,
    locationId = locationId,
    date = date,
    description = description,
    type = type,
    currency = currency,
    clientUuid = clientUuid,
    syncedAt = Instant.now(),
)
