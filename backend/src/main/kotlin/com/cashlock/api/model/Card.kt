package com.cashlock.api.model

import jakarta.persistence.*
import java.math.BigDecimal
import java.util.UUID

@Entity
@Table(name = "cards", schema = "app")
class Card(
    @Id
    @Column(name = "id")
    val id: UUID = UUID.randomUUID(),

    @Column(name = "user_id", nullable = false)
    val userId: UUID,

    @Column(name = "name", nullable = false)
    val name: String,

    @Column(name = "type")
    val type: String?,

    @Column(name = "last_four")
    val lastFour: String?,

    @Column(name = "color")
    val color: String?,

    @Column(name = "is_default", nullable = false)
    val isDefault: Boolean = false,

    @Column(name = "value", nullable = false)
    val value: BigDecimal = BigDecimal.ZERO,

    @Column(name = "is_archived", nullable = false)
    val isArchived: Boolean = false,

    @Column(name = "account_id")
    val accountId: UUID? = null,
)
