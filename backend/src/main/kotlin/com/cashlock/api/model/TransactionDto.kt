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
    val cardId: UUID?,
    val date: LocalDate,
    val note: String?,
    val clientUuid: UUID?,
    val createdAt: Instant,
)

data class CreateTransactionDto(
    @field:NotNull val amount: BigDecimal,
    val categoryId: UUID?,
    val cardId: UUID?,
    @field:NotNull val date: LocalDate,
    val note: String?,
    val clientUuid: UUID?,
)

fun Transaction.toDto() = TransactionDto(
    id = id,
    userId = userId,
    amount = amount,
    categoryId = categoryId,
    cardId = cardId,
    date = date,
    note = note,
    clientUuid = clientUuid,
    createdAt = createdAt,
)

fun CreateTransactionDto.toEntity(userId: UUID) = Transaction(
    userId = userId,
    amount = amount,
    categoryId = categoryId,
    cardId = cardId,
    date = date,
    note = note,
    clientUuid = clientUuid,
    syncedAt = Instant.now(),
)
