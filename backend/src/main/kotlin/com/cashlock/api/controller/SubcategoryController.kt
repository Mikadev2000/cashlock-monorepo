package com.cashlock.api.controller

import com.cashlock.api.model.CreateSubcategoryDto
import com.cashlock.api.model.Subcategory
import com.cashlock.api.model.SubcategoryDto
import com.cashlock.api.model.toDto
import com.cashlock.api.model.toEntity
import com.cashlock.api.repository.SubcategoryRepository
import com.cashlock.api.service.OwnershipGuard
import org.springframework.http.ResponseEntity
import org.springframework.security.core.annotation.AuthenticationPrincipal
import org.springframework.web.bind.annotation.DeleteMapping
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.PutMapping
import org.springframework.web.bind.annotation.RequestBody
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RestController
import java.util.UUID

@RestController
@RequestMapping("/api/v1/subcategories")
class SubcategoryController(
    private val subcategoryRepo: SubcategoryRepository,
    private val ownership: OwnershipGuard,
) {

    @PostMapping
    fun create(
        @AuthenticationPrincipal userId: UUID,
        @RequestBody dto: CreateSubcategoryDto,
    ): ResponseEntity<SubcategoryDto> {
        ownership.visibleCategory(userId, dto.categoryId)
        val saved = subcategoryRepo.save(dto.toEntity(userId))
        return ResponseEntity.ok(saved.toDto())
    }

    @PutMapping("/{id}")
    fun update(
        @AuthenticationPrincipal userId: UUID,
        @PathVariable id: UUID,
        @RequestBody dto: CreateSubcategoryDto,
    ): ResponseEntity<SubcategoryDto> {
        val existing = subcategoryRepo.findById(id).orElse(null) ?: return ResponseEntity.notFound().build()
        if (existing.userId != null && existing.userId != userId) return ResponseEntity.status(403).build()
        ownership.visibleCategory(userId, dto.categoryId)
        val updated = Subcategory(
            id = id,
            userId = userId,
            categoryId = dto.categoryId,
            name = dto.name,
            icon = dto.icon,
            isDefault = existing.isDefault,
            isArchived = existing.isArchived,
            excludeFromAnalytics = dto.excludeFromAnalytics,
        )
        return ResponseEntity.ok(subcategoryRepo.save(updated).toDto())
    }

    @DeleteMapping("/{id}")
    fun delete(
        @AuthenticationPrincipal userId: UUID,
        @PathVariable id: UUID,
    ): ResponseEntity<Void> {
        val existing = subcategoryRepo.findById(id).orElse(null) ?: return ResponseEntity.notFound().build()
        if (existing.userId != null && existing.userId != userId) return ResponseEntity.status(403).build()
        subcategoryRepo.save(Subcategory(id = existing.id, userId = existing.userId, categoryId = existing.categoryId, name = existing.name, icon = existing.icon, isDefault = existing.isDefault, isArchived = true, excludeFromAnalytics = existing.excludeFromAnalytics))
        return ResponseEntity.noContent().build()
    }
}
