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
    val excludeFromAnalytics: Boolean,
)

data class CreateSubcategoryDto(
    val categoryId: UUID,
    val name: String,
    val icon: String?,
    val excludeFromAnalytics: Boolean = false,
)

fun Subcategory.toDto() = SubcategoryDto(
    id = id,
    userId = userId,
    categoryId = categoryId,
    name = name,
    icon = icon,
    isDefault = isDefault,
    isArchived = isArchived,
    excludeFromAnalytics = excludeFromAnalytics,
)

fun CreateSubcategoryDto.toEntity(userId: UUID) = Subcategory(
    userId = userId,
    categoryId = categoryId,
    name = name,
    icon = icon,
    excludeFromAnalytics = excludeFromAnalytics,
)
