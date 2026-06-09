package com.cashlock.api.model

import jakarta.persistence.*
import org.hibernate.annotations.CreationTimestamp
import org.hibernate.annotations.UpdateTimestamp
import java.math.BigDecimal
import java.time.Instant
import java.time.LocalDate
import java.util.UUID

enum class AccountBudgetType {
    SPENDING_LIMIT,
    SAVINGS_TARGET,
}

enum class AccountBudgetPeriod {
    WEEKLY,
    MONTHLY,
}

@Entity
@Table(name = "account_budgets", schema = "app")
class AccountBudget(
    @Id
    @Column(name = "id")
    val id: UUID = UUID.randomUUID(),

    @Column(name = "user_id", nullable = false)
    val userId: UUID,

    @Column(name = "account_id", nullable = false)
    val accountId: UUID,

    @Column(name = "amount", nullable = false)
    val amount: BigDecimal,

    @Enumerated(EnumType.STRING)
    @Column(name = "budget_type", nullable = false)
    val budgetType: AccountBudgetType,

    @Enumerated(EnumType.STRING)
    @Column(name = "period", nullable = false)
    val period: AccountBudgetPeriod = AccountBudgetPeriod.MONTHLY,

    @Column(name = "start_date", nullable = false)
    val startDate: LocalDate,

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    val createdAt: Instant = Instant.now(),

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    val updatedAt: Instant = Instant.now(),
)
