package com.cashlock.api.model

import jakarta.persistence.*
import java.util.UUID

@Entity
@Table(name = "subcategories", schema = "app")
class Subcategory(
    @Id
    @Column(name = "id")
    val id: UUID = UUID.randomUUID(),

    @Column(name = "user_id")
    val userId: UUID?,

    @Column(name = "category_id", nullable = false)
    val categoryId: UUID,

    @Column(name = "name", nullable = false)
    val name: String,

    @Column(name = "icon")
    val icon: String?,

    @Column(name = "is_default", nullable = false)
    val isDefault: Boolean = false,

    @Column(name = "is_archived", nullable = false)
    val isArchived: Boolean = false,

    @Column(name = "exclude_from_analytics", nullable = false)
    val excludeFromAnalytics: Boolean = false
)
