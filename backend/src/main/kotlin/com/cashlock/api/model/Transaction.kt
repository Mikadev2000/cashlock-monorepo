package com.cashlock.api.model

import com.cashlock.api.crypto.TransactionDescriptionConverter
import jakarta.persistence.*
import java.math.BigDecimal
import java.time.Instant
import java.time.LocalDate
import java.util.UUID

@Entity
@Table(name = "transactions", schema = "app")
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

    @Column(name = "subcategory_id")
    val subcategoryId: UUID?,

    @Column(name = "card_id")
    val cardId: UUID?,

    @Column(name = "to_card_id")
    val toCardId: UUID?,

    @Column(name = "brand_id")
    val brandId: UUID?,

    @Column(name = "location_id")
    val locationId: UUID?,

    @Column(name = "date", nullable = false)
    val date: LocalDate,

    @Column(name = "description")
    @Convert(converter = TransactionDescriptionConverter::class)
    val description: String?,

    @Enumerated(EnumType.STRING)
    @Column(name = "type")
    val type: TransactionType?,

    @Column(name = "currency", nullable = false)
    val currency: String = "GBP",

    @Column(name = "client_uuid", unique = true)
    val clientUuid: UUID?,

    @Column(name = "synced_at")
    val syncedAt: Instant?,

    @Column(name = "account_id")
    val accountId: UUID?,

    @Column(name = "to_account_id")
    val toAccountId: UUID?,

    @Column(name = "created_at", nullable = false)
    val createdAt: Instant = Instant.now(),

    @Column(name = "updated_at", nullable = false)
    val updatedAt: Instant = Instant.now()
)
