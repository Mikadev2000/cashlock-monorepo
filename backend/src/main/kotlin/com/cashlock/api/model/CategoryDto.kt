package com.cashlock.api.model

import java.util.UUID

data class CategoryDto(
    val id: UUID,
    val userId: UUID?,
    val name: String,
    val icon: String?,
    val colour: String?,
    val isDefault: Boolean,
    val isArchived: Boolean,
)

data class CreateCategoryDto(
    val name: String,
    val icon: String?,
    val colour: String?,
)

fun Category.toDto() = CategoryDto(
    id = id,
    userId = userId,
    name = name,
    icon = icon,
    colour = colour,
    isDefault = isDefault,
    isArchived = isArchived,
)

fun CreateCategoryDto.toEntity(userId: UUID) = Category(
    userId = userId,
    name = name,
    icon = icon,
    colour = colour,
)
