package com.cashlock.api.model

import java.util.UUID

data class CategoryWithSubcategoriesDto(
    val id: UUID,
    val name: String,
    val icon: String?,
    val color: String?,
    val excludeFromAnalytics: Boolean,
    val subcategories: List<SubcategoryDto>,
)

data class CategoryDto(
    val id: UUID,
    val userId: UUID?,
    val name: String,
    val icon: String?,
    val color: String?,
    val isDefault: Boolean,
    val isArchived: Boolean,
    val excludeFromAnalytics: Boolean,
)

data class CreateCategoryDto(
    val name: String,
    val icon: String?,
    val color: String?,
    val excludeFromAnalytics: Boolean = false,
)

fun Category.toDto() = CategoryDto(
    id = id,
    userId = userId,
    name = name,
    icon = icon,
    color = color,
    isDefault = isDefault,
    isArchived = isArchived,
    excludeFromAnalytics = excludeFromAnalytics,
)

fun CreateCategoryDto.toEntity(userId: UUID) = Category(
    userId = userId,
    name = name,
    icon = icon,
    color = color,
    isDefault = false,
    excludeFromAnalytics = excludeFromAnalytics,
)
