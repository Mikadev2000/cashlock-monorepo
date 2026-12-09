package com.cashlock.api.model

import jakarta.persistence.*
import org.hibernate.annotations.CreationTimestamp
import org.hibernate.annotations.UpdateTimestamp
import java.math.BigDecimal
import java.time.Instant
import java.util.UUID

@Entity
@Table(name = "forecast_bills", schema = "app")
class ForecastBill(
    @Id
    @Column(name = "id")
    val id: UUID = UUID.randomUUID(),

    @Column(name = "forecast_id", nullable = false)
    val forecastId: UUID,

    @Column(name = "name", nullable = false)
    val name: String = "",

    @Column(name = "amount", nullable = false)
    val amount: BigDecimal = BigDecimal.ZERO,

    @Column(name = "position", nullable = false)
    val position: Int,

    @Column(name = "category_id")
    val categoryId: UUID? = null,

    @Column(name = "subcategory_id")
    val subcategoryId: UUID? = null,

    @Column(name = "brand_id")
    val brandId: UUID? = null,

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    val createdAt: Instant = Instant.now(),

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    val updatedAt: Instant = Instant.now(),
)
