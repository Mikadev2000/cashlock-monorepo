package com.cashlock.api.model

import com.cashlock.api.crypto.LocationAddressConverter
import com.cashlock.api.crypto.LocationLatitudeConverter
import com.cashlock.api.crypto.LocationLongitudeConverter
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

    // name stays plaintext: transactions look locations up by name (see SECURITY.md).
    @Column(name = "address")
    @Convert(converter = LocationAddressConverter::class)
    val address: String?,

    @Column(name = "latitude")
    @Convert(converter = LocationLatitudeConverter::class)
    val latitude: Double?,

    @Column(name = "longitude")
    @Convert(converter = LocationLongitudeConverter::class)
    val longitude: Double?,

    @Column(name = "is_default", nullable = false)
    val isDefault: Boolean = false
)
