package com.cashlock.api.model

import jakarta.persistence.*
import java.util.UUID

@Entity
@Table(name = "brands", schema = "app")
class Brand(
    @Id
    @Column(name = "id")
    val id: UUID = UUID.randomUUID(),

    @Column(name = "user_id")
    val userId: UUID?,

    @Column(name = "category_id")
    val categoryId: UUID?,

    @Column(name = "name", nullable = false)
    val name: String,

    @Column(name = "logo")
    val logo: String?,

    @Column(name = "color")
    val color: String?,

    @Column(name = "is_default", nullable = false)
    val isDefault: Boolean = false,

    @Column(name = "is_archived", nullable = false)
    val isArchived: Boolean = false
)
