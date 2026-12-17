package com.cashlock.api.model

import jakarta.persistence.*
import org.hibernate.annotations.CreationTimestamp
import org.hibernate.annotations.JdbcTypeCode
import org.hibernate.annotations.UpdateTimestamp
import org.hibernate.type.SqlTypes
import java.time.Instant
import java.util.UUID

@Entity
@Table(name = "user_settings", schema = "app")
class UserSettings(
    @Id
    @Column(name = "user_id")
    val userId: UUID,

    // SMALLINT in the database (V21); without this Hibernate's schema validation expects INTEGER.
    @JdbcTypeCode(SqlTypes.SMALLINT)
    @Column(name = "month_start_day", nullable = false)
    var monthStartDay: Int = 1,

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    val createdAt: Instant = Instant.now(),

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    val updatedAt: Instant = Instant.now(),
)
