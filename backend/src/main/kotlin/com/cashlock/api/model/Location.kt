package com.cashlock.api.model

import jakarta.persistence.*
import java.util.UUID

@Entity
@Table(name = "locations", schema = "app")
class Location(
    @Id
    @Column(name = "id")
    val id: UUID = UUID.randomUUID(),

    @Column(name = "user_id")
    val userId: UUID?,

    @Column(name = "name", nullable = false)
    val name: String,

    @Column(name = "address")
    val address: String?,

    @Column(name = "latitude")
    val latitude: Double?,

    @Column(name = "longitude")
    val longitude: Double?,

    @Column(name = "is_default", nullable = false)
    val isDefault: Boolean = false
)
