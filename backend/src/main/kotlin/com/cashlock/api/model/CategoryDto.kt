package com.cashlock.api.model

import java.util.UUID

data class CategoryWithSubcategoriesDto(
    val id: UUID,
    val name: String,
    val icon: String?,
    val color: String?,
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
)

data class CreateCategoryDto(
    val name: String,
    val icon: String?,
    val color: String?,
    val isDefault: Boolean = false,
)

fun Category.toDto() = CategoryDto(
    id = id,
    userId = userId,
    name = name,
    icon = icon,
    color = color,
    isDefault = isDefault,
    isArchived = isArchived,
)

fun CreateCategoryDto.toEntity(userId: UUID) = Category(
    userId = userId,
    name = name,
    icon = icon,
    color = color,
    isDefault = isDefault,
)
