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
    val categoryName: String?,
    val subcategoryName: String?,
    val cardName: String?,
    val toCardName: String?,
    val brandName: String?,
    val locationName: String?,
    val date: LocalDate,
    val description: String?,
    val type: TransactionType?,
    val currency: String,
    val clientUuid: UUID?,
    val createdAt: Instant,
)

data class CreateTransactionDto(
    @field:NotNull val amount: BigDecimal,
    val categoryName: String?,
    val subcategoryName: String?,
    val cardName: String?,
    val toCardName: String?,
    val brandName: String?,
    val locationName: String?,
    @field:NotNull val date: LocalDate,
    val description: String?,
    val type: TransactionType?,
    val currency: String = "GBP",
    val clientUuid: UUID?,
)

data class UpdateTransactionDto(
    @field:NotNull val amount: BigDecimal,
    val categoryName: String?,
    val subcategoryName: String?,
    val cardName: String?,
    val toCardName: String?,
    val brandName: String?,
    val locationName: String?,
    @field:NotNull val date: LocalDate,
    val description: String?,
    val type: TransactionType?,
    val currency: String = "GBP",
)
