package com.cashlock.api.controller

import com.cashlock.api.model.BrandDto
import com.cashlock.api.model.CreateBrandDto
import com.cashlock.api.model.toDto
import com.cashlock.api.model.toEntity
import com.cashlock.api.repository.BrandRepository
import org.springframework.http.ResponseEntity
import org.springframework.security.core.annotation.AuthenticationPrincipal
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.RequestBody
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RestController
import java.util.UUID

@RestController
@RequestMapping("/api/v1/brands")
class BrandController(private val brandRepo: BrandRepository) {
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
        val saved = brandRepo.save(dto.toEntity(userId))
        return ResponseEntity.ok(saved.toDto())
    }
}
