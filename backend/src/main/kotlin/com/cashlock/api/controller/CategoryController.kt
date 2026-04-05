package com.cashlock.api.controller

import com.cashlock.api.model.CategoryDto
import com.cashlock.api.model.CategoryWithSubcategoriesDto
import com.cashlock.api.model.CreateCategoryDto
import com.cashlock.api.model.toDto
import com.cashlock.api.model.toEntity
import com.cashlock.api.repository.CategoryRepository
import com.cashlock.api.repository.SubcategoryRepository
import org.springframework.http.ResponseEntity
import org.springframework.security.core.annotation.AuthenticationPrincipal
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PostMapping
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
                    id           = cat.id,
                    name         = cat.name,
                    icon         = cat.icon,
                    color        = cat.color,
                    subcategories = subcategoryRepo.findByCategoryIdAndIsArchivedFalse(cat.id).map { it.toDto() },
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
}
