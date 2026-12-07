package com.cashlock.api.controller

import com.cashlock.api.model.Account
import com.cashlock.api.model.Card
import com.cashlock.api.model.CardDto
import com.cashlock.api.model.CreateCardDto
import com.cashlock.api.model.UpdateCardDto
import com.cashlock.api.model.toDto
import com.cashlock.api.model.toEntity
import com.cashlock.api.repository.AccountRepository
import com.cashlock.api.repository.CardRepository
import com.cashlock.api.service.OwnershipGuard
import org.springframework.http.HttpStatus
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
import org.springframework.web.server.ResponseStatusException
import java.util.UUID

@RestController
@RequestMapping("/api/v1/cards")
class CardController(
    private val cardRepo: CardRepository,
    private val accountRepo: AccountRepository,
    private val ownership: OwnershipGuard,
) {
    @GetMapping
    fun list(@AuthenticationPrincipal userId: UUID): ResponseEntity<List<CardDto>> {
        val cards = cardRepo.findByUserIdAndIsArchivedFalse(userId)
        val accountIds = cards.mapNotNull { it.accountId }.toSet()
        val accounts = if (accountIds.isEmpty()) emptyMap()
                       else accountRepo.findAllById(accountIds).filter { it.userId == userId }.associateBy { it.id }
        return ResponseEntity.ok(cards.map { it.toDto(accounts[it.accountId]?.name) })
    }

    @PostMapping
    fun create(
        @AuthenticationPrincipal userId: UUID,
        @RequestBody dto: CreateCardDto,
    ): ResponseEntity<CardDto> {
        val accountName = dto.accountId?.let { ownership.ownedAccount(userId, it).name }
        if (dto.isDefault) clearOtherDefaults(userId, null)
        val saved = cardRepo.save(dto.toEntity(userId))
        return ResponseEntity.ok(saved.toDto(accountName))
    }

    @PutMapping("/{id}")
    fun update(
        @AuthenticationPrincipal userId: UUID,
        @PathVariable id: UUID,
        @RequestBody dto: UpdateCardDto,
    ): ResponseEntity<CardDto> {
        val existing = ownedCard(userId, id)
        val accountName = dto.accountId?.let { ownership.ownedAccount(userId, it).name }
        if (dto.isDefault) clearOtherDefaults(userId, id)
        val updated = cardRepo.save(Card(
            id        = existing.id,
            userId    = userId,
            name      = dto.name,
            type      = dto.type,
            lastFour  = dto.lastFour,
            color     = dto.color,
            isDefault = dto.isDefault,
            value     = dto.value,
            isArchived = existing.isArchived,
            accountId = dto.accountId,
        ))
        return ResponseEntity.ok(updated.toDto(accountName))
    }

    private fun ownedCard(userId: UUID, id: UUID): Card =
        cardRepo.findById(id).orElse(null)?.takeIf { it.userId == userId }
            ?: throw ResponseStatusException(HttpStatus.NOT_FOUND, "Card not found")

    private fun clearOtherDefaults(userId: UUID, excludeId: UUID?) {
        cardRepo.findByUserIdAndIsArchivedFalseAndIsDefaultTrue(userId)
            .filter { it.id != excludeId }
            .forEach { c ->
                cardRepo.save(Card(
                    id        = c.id,
                    userId    = c.userId,
                    name      = c.name,
                    type      = c.type,
                    lastFour  = c.lastFour,
                    color     = c.color,
                    isDefault = false,
                    value     = c.value,
                    isArchived = c.isArchived,
                    accountId = c.accountId,
                ))
            }
    }

    @DeleteMapping("/{id}")
    fun archive(
        @AuthenticationPrincipal userId: UUID,
        @PathVariable id: UUID,
    ): ResponseEntity<Void> {
        val existing = ownedCard(userId, id)
        cardRepo.save(Card(
            id        = existing.id,
            userId    = userId,
            name      = existing.name,
            type      = existing.type,
            lastFour  = existing.lastFour,
            color     = existing.color,
            isDefault = existing.isDefault,
            value     = existing.value,
            isArchived = true,
            accountId = existing.accountId,
        ))
        return ResponseEntity.noContent().build()
    }
}
