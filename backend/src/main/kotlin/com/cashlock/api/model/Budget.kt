package com.cashlock.api.model

import jakarta.persistence.*
import org.hibernate.annotations.CreationTimestamp
import org.hibernate.annotations.UpdateTimestamp
import java.math.BigDecimal
import java.time.Instant
import java.time.LocalDate
import java.util.UUID

@Entity
@Table(name = "budgets", schema = "app")
class Budget(
    @Id
    @Column(name = "id")
    val id: UUID = UUID.randomUUID(),

    @Column(name = "user_id", nullable = false)
    val userId: UUID,

    @Column(name = "category_id")
    val categoryId: UUID?,

    @Column(name = "subcategory_id")
    val subcategoryId: UUID?,

    @Column(name = "amount", nullable = false)
    val amount: BigDecimal,

    @Column(name = "rollover", nullable = false)
    val rollover: Boolean = true,

    @Column(name = "rollover_cap")
    val rolloverCap: BigDecimal?,

    @Column(name = "start_date", nullable = false)
    val startDate: LocalDate,

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    val createdAt: Instant = Instant.now(),

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    val updatedAt: Instant = Instant.now(),
)
