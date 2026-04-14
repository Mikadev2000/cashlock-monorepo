package com.cashlock.api.model

import jakarta.persistence.*
import java.time.Instant
import java.util.UUID

@Entity
@Table(name = "audit_log", schema = "app")
class AuditLog(
    @Id
    @Column(name = "id")
    val id: UUID = UUID.randomUUID(),

    @Column(name = "user_id", nullable = false)
    val userId: UUID,

    @Column(name = "entity_type", nullable = false)
    val entityType: String,

    @Column(name = "entity_id", nullable = false)
    val entityId: UUID,

    @Column(name = "action", nullable = false)
    val action: String,

    @Column(name = "payload")
    val payload: String?,

    @Column(name = "timestamp", nullable = false)
    val timestamp: Instant = Instant.now()
)
