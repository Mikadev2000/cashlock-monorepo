package com.cashlock.api.model

import java.util.UUID

data class SubcategoryDto(
    val id: UUID,
    val userId: UUID?,
    val categoryId: UUID,
    val name: String,
    val icon: String?,
    val isDefault: Boolean,
    val isArchived: Boolean,
)

data class CreateSubcategoryDto(
    val categoryId: UUID,
    val name: String,
    val icon: String?,
)

fun Subcategory.toDto() = SubcategoryDto(
    id = id,
    userId = userId,
    categoryId = categoryId,
    name = name,
    icon = icon,
    isDefault = isDefault,
    isArchived = isArchived,
)

fun CreateSubcategoryDto.toEntity(userId: UUID) = Subcategory(
    userId = userId,
    categoryId = categoryId,
    name = name,
    icon = icon,
)
