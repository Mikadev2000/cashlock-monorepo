package com.cashlock.api.model

import java.util.UUID

data class BrandDto(
    val id: UUID,
    val userId: UUID?,
    val categoryId: UUID?,
    val name: String,
    val logo: String?,
    val color: String?,
    val isDefault: Boolean,
    val isArchived: Boolean,
)

data class CreateBrandDto(
    val categoryId: UUID?,
    val name: String,
    val logo: String?,
    val color: String?,
    val isDefault: Boolean = false,
)

fun Brand.toDto() = BrandDto(
    id = id,
    userId = userId,
    categoryId = categoryId,
    name = name,
    logo = logo,
    color = color,
    isDefault = isDefault,
    isArchived = isArchived,
)

fun CreateBrandDto.toEntity(userId: UUID) = Brand(
    userId = userId,
    categoryId = categoryId,
    name = name,
    logo = logo,
    color = color,
    isDefault = isDefault,
)
