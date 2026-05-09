package com.cashlock.api.controller

import com.cashlock.api.model.Category
import com.cashlock.api.model.CategoryDto
import com.cashlock.api.model.CategoryWithSubcategoriesDto
import com.cashlock.api.model.CreateCategoryDto
import com.cashlock.api.model.toDto
import com.cashlock.api.model.toEntity
import com.cashlock.api.repository.CategoryRepository
import com.cashlock.api.repository.SubcategoryRepository
import org.springframework.http.ResponseEntity
import org.springframework.security.core.annotation.AuthenticationPrincipal
import org.springframework.web.bind.annotation.DeleteMapping
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.PutMapping
import org.springframework.web.bind.annotation.RequestBody
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RestController
import java.util.UUID

@RestController
@RequestMapping("/api/v1/categories")
class CategoryController(
    private val categoryRepo: CategoryRepository,
    private val subcategoryRepo: SubcategoryRepository,
) {
    @GetMapping
    fun list(@AuthenticationPrincipal userId: UUID): ResponseEntity<List<CategoryWithSubcategoriesDto>> {
        val result = categoryRepo.findByUserIdOrIsDefaultTrue(userId)
            .filter { !it.isArchived }
            .map { cat ->
                CategoryWithSubcategoriesDto(
                    id                   = cat.id,
                    name                 = cat.name,
                    icon                 = cat.icon,
                    color                = cat.color,
                    excludeFromAnalytics = cat.excludeFromAnalytics,
                    subcategories        = subcategoryRepo.findByCategoryIdAndIsArchivedFalse(cat.id).map { it.toDto() },
                )
            }
        return ResponseEntity.ok(result)
    }

    @PostMapping
    fun create(
        @AuthenticationPrincipal userId: UUID,
        @RequestBody dto: CreateCategoryDto,
    ): ResponseEntity<CategoryDto> {
        val saved = categoryRepo.save(dto.toEntity(userId))
        return ResponseEntity.ok(saved.toDto())
    }

    @PutMapping("/{id}")
    fun update(
        @AuthenticationPrincipal userId: UUID,
        @PathVariable id: UUID,
        @RequestBody dto: CreateCategoryDto,
    ): ResponseEntity<CategoryDto> {
        val existing = categoryRepo.findById(id).orElse(null) ?: return ResponseEntity.notFound().build()
        if (existing.userId != null && existing.userId != userId) return ResponseEntity.status(403).build()
        val updated = Category(
            id = id,
            userId = userId,
            name = dto.name,
            icon = dto.icon,
            color = dto.color,
            isDefault = existing.isDefault,
            isArchived = existing.isArchived,
            excludeFromAnalytics = dto.excludeFromAnalytics,
        )
        return ResponseEntity.ok(categoryRepo.save(updated).toDto())
    }

    @DeleteMapping("/{id}")
    fun delete(
        @AuthenticationPrincipal userId: UUID,
        @PathVariable id: UUID,
    ): ResponseEntity<Void> {
        val existing = categoryRepo.findById(id).orElse(null) ?: return ResponseEntity.notFound().build()
        if (existing.userId != null && existing.userId != userId) return ResponseEntity.status(403).build()
        categoryRepo.save(Category(id = existing.id, userId = existing.userId, name = existing.name, icon = existing.icon, color = existing.color, isDefault = existing.isDefault, isArchived = true, excludeFromAnalytics = existing.excludeFromAnalytics))
        return ResponseEntity.noContent().build()
    }
}
