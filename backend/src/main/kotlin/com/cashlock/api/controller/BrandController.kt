package com.cashlock.api.controller

import com.cashlock.api.model.Brand
import com.cashlock.api.model.BrandDto
import com.cashlock.api.model.CreateBrandDto
import com.cashlock.api.model.toDto
import com.cashlock.api.model.toEntity
import com.cashlock.api.repository.BrandRepository
import com.cashlock.api.service.OwnershipGuard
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
@RequestMapping("/api/v1/brands")
class BrandController(
    private val brandRepo: BrandRepository,
    private val ownership: OwnershipGuard,
) {
    @GetMapping
    fun list(@AuthenticationPrincipal userId: UUID): ResponseEntity<List<BrandDto>> {
        return ResponseEntity.ok(
            brandRepo.findByUserIdOrIsDefaultTrue(userId)
                .filter { !it.isArchived }
                .map { it.toDto() }
        )
    }

    @PostMapping
    fun create(
        @AuthenticationPrincipal userId: UUID,
        @RequestBody dto: CreateBrandDto,
    ): ResponseEntity<BrandDto> {
        dto.categoryId?.let { ownership.visibleCategory(userId, it) }
        val saved = brandRepo.save(dto.toEntity(userId))
        return ResponseEntity.ok(saved.toDto())
    }

    @PutMapping("/{id}")
    fun update(
        @AuthenticationPrincipal userId: UUID,
        @PathVariable id: UUID,
        @RequestBody dto: CreateBrandDto,
    ): ResponseEntity<BrandDto> {
        val existing = brandRepo.findById(id).orElse(null) ?: return ResponseEntity.notFound().build()
        if (existing.userId != userId) return ResponseEntity.status(403).build()
        dto.categoryId?.let { ownership.visibleCategory(userId, it) }
        val updated = Brand(
            id = id,
            userId = userId,
            categoryId = dto.categoryId,
            name = dto.name,
            logo = dto.logo,
            color = dto.color,
            isDefault = existing.isDefault,
            isArchived = existing.isArchived,
        )
        return ResponseEntity.ok(brandRepo.save(updated).toDto())
    }

    @DeleteMapping("/{id}")
    fun delete(
        @AuthenticationPrincipal userId: UUID,
        @PathVariable id: UUID,
    ): ResponseEntity<Void> {
        val existing = brandRepo.findById(id).orElse(null) ?: return ResponseEntity.notFound().build()
        if (existing.userId != userId) return ResponseEntity.status(403).build()
        brandRepo.save(Brand(id = existing.id, userId = existing.userId, categoryId = existing.categoryId, name = existing.name, logo = existing.logo, color = existing.color, isDefault = existing.isDefault, isArchived = true))
        return ResponseEntity.noContent().build()
    }
}
