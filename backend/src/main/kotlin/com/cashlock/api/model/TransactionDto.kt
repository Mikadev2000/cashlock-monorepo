package com.cashlock.api.model

import com.fasterxml.jackson.annotation.JsonAlias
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
    val accountId: UUID?,
    val toAccountId: UUID?,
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
    @JsonAlias("client_uuid") val clientUuid: UUID?,
    val accountId: UUID? = null,
    val toAccountId: UUID? = null,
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
    val accountId: UUID? = null,
    val toAccountId: UUID? = null,
)
