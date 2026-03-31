package com.cashlock.api.model

import java.util.UUID

data class LocationDto(
    val id: UUID,
    val userId: UUID?,
    val name: String,
    val address: String?,
    val latitude: Double?,
    val longitude: Double?,
    val isDefault: Boolean,
)

data class CreateLocationDto(
    val name: String,
    val address: String?,
    val latitude: Double?,
    val longitude: Double?,
)

fun Location.toDto() = LocationDto(
    id = id,
    userId = userId,
    name = name,
    address = address,
    latitude = latitude,
    longitude = longitude,
    isDefault = isDefault,
)

fun CreateLocationDto.toEntity(userId: UUID) = Location(
    userId = userId,
    name = name,
    address = address,
    latitude = latitude,
    longitude = longitude,
)
