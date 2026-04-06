package com.cashlock.api.controller

import com.cashlock.api.model.CreateSubcategoryDto
import com.cashlock.api.model.SubcategoryDto
import com.cashlock.api.model.toDto
import com.cashlock.api.model.toEntity
import com.cashlock.api.repository.SubcategoryRepository
import org.springframework.http.ResponseEntity
import org.springframework.security.core.annotation.AuthenticationPrincipal
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.RequestBody
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RestController
import java.util.UUID

@RestController
@RequestMapping("/api/v1/subcategories")
class SubcategoryController(private val subcategoryRepo: SubcategoryRepository) {

    @PostMapping
    fun create(
        @AuthenticationPrincipal userId: UUID,
        @RequestBody dto: CreateSubcategoryDto,
    ): ResponseEntity<SubcategoryDto> {
        val saved = subcategoryRepo.save(dto.toEntity(userId))
        return ResponseEntity.ok(saved.toDto())
    }
}
