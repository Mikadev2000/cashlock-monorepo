package com.cashlock.api.model

import jakarta.persistence.*
import java.math.BigDecimal
import java.time.Instant
import java.time.LocalDate
import java.util.UUID

@Entity
@Table(name = "transactions")
class Transaction(
    @Id
    @Column(name = "id")
    val id: UUID = UUID.randomUUID(),

    @Column(name = "user_id", nullable = false)
    val userId: UUID,

    @Column(name = "amount", nullable = false)
    val amount: BigDecimal,

    @Column(name = "category_id")
    val categoryId: UUID?,

    @Column(name = "card_id")
    val cardId: UUID?,

    @Column(name = "date", nullable = false)
    val date: LocalDate,

    @Column(name = "note")
    val note: String?,

    @Column(name = "client_uuid", unique = true)
    val clientUuid: UUID?,

    @Column(name = "synced_at")
    val syncedAt: Instant?,

    @Column(name = "created_at", nullable = false)
    val createdAt: Instant = Instant.now(),

    @Column(name = "updated_at", nullable = false)
    val updatedAt: Instant = Instant.now()
)
