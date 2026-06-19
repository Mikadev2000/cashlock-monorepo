package com.cashlock.api.model

import jakarta.persistence.*
import org.hibernate.annotations.CreationTimestamp
import org.hibernate.annotations.UpdateTimestamp
import java.math.BigDecimal
import java.time.Instant
import java.util.UUID

enum class AccountType {
    CURRENT,
    SAVINGS,
    CASH_ISA,
    STOCKS_ISA,
    LISA,
    HTB_ISA,
    PENSION,
    INVESTMENT,
    CREDIT,
    CASH,
}

@Entity
@Table(name = "accounts", schema = "app")
class Account(
    @Id
    @Column(name = "id")
    val id: UUID = UUID.randomUUID(),

    @Column(name = "user_id", nullable = false)
    val userId: UUID,

    @Column(name = "name", nullable = false)
    val name: String,

    @Enumerated(EnumType.STRING)
    @Column(name = "type", nullable = false)
    val type: AccountType,

    @Column(name = "institution")
    val institution: String?,

    @Column(name = "initial_balance", nullable = false)
    val initialBalance: BigDecimal = BigDecimal.ZERO,

    @Column(name = "currency", nullable = false)
    val currency: String = "GBP",

    @Column(name = "is_default", nullable = false)
    val isDefault: Boolean = false,

    @Column(name = "is_archived", nullable = false)
    val isArchived: Boolean = false,

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    val createdAt: Instant = Instant.now(),

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    val updatedAt: Instant = Instant.now(),
)
