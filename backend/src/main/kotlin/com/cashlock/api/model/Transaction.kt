package com.cashlock.api.model

import java.math.BigDecimal
import java.time.LocalDate
import java.util.UUID

data class Transaction(
    val id: UUID,
    val userId: UUID,
    val amount: BigDecimal,
    val categoryId: UUID?,
    val cardId: UUID?,
    val date: LocalDate,
    val note: String?,
)
