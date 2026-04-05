package com.cashlock.api.controller

import com.cashlock.api.model.CardDto
import com.cashlock.api.model.CreateCardDto
import com.cashlock.api.model.toDto
import com.cashlock.api.model.toEntity
import com.cashlock.api.repository.CardRepository
import org.springframework.http.ResponseEntity
import org.springframework.security.core.annotation.AuthenticationPrincipal
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.RequestBody
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RestController
import java.util.UUID

@RestController
@RequestMapping("/api/v1/cards")
class CardController(private val cardRepo: CardRepository) {
    @GetMapping
    fun list(@AuthenticationPrincipal userId: UUID): ResponseEntity<List<CardDto>> {
        return ResponseEntity.ok(cardRepo.findByUserIdAndIsArchivedFalse(userId).map { it.toDto() })
    }

    @PostMapping
    fun create(
        @AuthenticationPrincipal userId: UUID,
        @RequestBody dto: CreateCardDto,
    ): ResponseEntity<CardDto> {
        val saved = cardRepo.save(dto.toEntity(userId))
        return ResponseEntity.ok(saved.toDto())
    }
}
