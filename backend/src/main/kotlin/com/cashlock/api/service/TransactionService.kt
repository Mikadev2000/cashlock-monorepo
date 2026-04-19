package com.cashlock.api.service

import com.cashlock.api.event.TransactionCreatedEvent
import com.cashlock.api.model.CreateTransactionDto
import com.cashlock.api.model.Transaction
import com.cashlock.api.model.TransactionDto
import com.cashlock.api.model.UpdateTransactionDto
import com.cashlock.api.repository.BrandRepository
import com.cashlock.api.repository.CardRepository
import com.cashlock.api.repository.CategoryRepository
import com.cashlock.api.repository.LocationRepository
import com.cashlock.api.repository.SubcategoryRepository
import com.cashlock.api.repository.TransactionRepository
import org.springframework.context.ApplicationEventPublisher
import org.springframework.data.domain.Page
import org.springframework.data.domain.PageRequest
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import java.time.Instant
import java.util.UUID

@Service
class TransactionService(
    private val repo: TransactionRepository,
    private val categoryRepo: CategoryRepository,
    private val subcategoryRepo: SubcategoryRepository,
    private val cardRepo: CardRepository,
    private val brandRepo: BrandRepository,
    private val locationRepo: LocationRepository,
    private val eventPublisher: ApplicationEventPublisher
) {

    fun findByUser(userId: UUID, page: Int, size: Int): Page<TransactionDto> {
        val pageable = PageRequest.of(page, size)
        val txPage = repo.findByUserIdOrderByDateDesc(userId, pageable)

        val categoryIds    = txPage.content.mapNotNull { it.categoryId }.toSet()
        val subcategoryIds = txPage.content.mapNotNull { it.subcategoryId }.toSet()
        val cardIds        = (txPage.content.mapNotNull { it.cardId } +
                              txPage.content.mapNotNull { it.toCardId }).toSet()
        val brandIds       = txPage.content.mapNotNull { it.brandId }.toSet()
        val locationIds    = txPage.content.mapNotNull { it.locationId }.toSet()

        val categoryNames    = if (categoryIds.isEmpty()) emptyMap()
                              else categoryRepo.findAllById(categoryIds).associate { it.id to it.name }
        val subcategoryNames = if (subcategoryIds.isEmpty()) emptyMap()
                              else subcategoryRepo.findAllById(subcategoryIds).associate { it.id to it.name }
        val cardNames        = if (cardIds.isEmpty()) emptyMap()
                              else cardRepo.findAllById(cardIds).associate { it.id to it.name }
        val brandNames       = if (brandIds.isEmpty()) emptyMap()
                              else brandRepo.findAllById(brandIds).associate { it.id to it.name }
        val locationNames    = if (locationIds.isEmpty()) emptyMap()
                              else locationRepo.findAllById(locationIds).associate { it.id to it.name }

        return txPage.map { tx ->
            TransactionDto(
                id              = tx.id,
                userId          = tx.userId,
                amount          = tx.amount,
                categoryName    = tx.categoryId?.let { categoryNames[it] },
                subcategoryName = tx.subcategoryId?.let { subcategoryNames[it] },
                cardName        = tx.cardId?.let { cardNames[it] },
                toCardName      = tx.toCardId?.let { cardNames[it] },
                brandName       = tx.brandId?.let { brandNames[it] },
                locationName    = tx.locationId?.let { locationNames[it] },
                date            = tx.date,
                description     = tx.description,
                type            = tx.type,
                currency        = tx.currency,
                clientUuid      = tx.clientUuid,
                createdAt       = tx.createdAt,
            )
        }
    }

    @Transactional
    fun create(dto: CreateTransactionDto, userId: UUID): TransactionDto {
        if (dto.clientUuid != null && repo.existsByClientUuidAndUserId(dto.clientUuid, userId)) {
            return enrichSingle(repo.findByClientUuidAndUserId(dto.clientUuid, userId)!!, userId)
        }

        val categoryId = dto.categoryName?.let {
            categoryRepo.findByUserOrDefaultAndName(userId, it).firstOrNull()?.id
        }
        val subcategoryId = dto.subcategoryName?.let { name ->
            categoryId?.let { catId ->
                subcategoryRepo.findByCategoryIdAndIsArchivedFalseAndName(catId, name)?.id
            }
        }
        val cardId      = dto.cardName?.let     { cardRepo.findByUserIdAndIsArchivedFalseAndName(userId, it)?.id }
        val toCardId    = dto.toCardName?.let   { cardRepo.findByUserIdAndIsArchivedFalseAndName(userId, it)?.id }
        val brandId     = dto.brandName?.let    { brandRepo.findByUserOrDefaultAndName(userId, it).firstOrNull()?.id }
        val locationId  = dto.locationName?.let { locationRepo.findByUserIdAndName(userId, it)?.id }

        val transaction = repo.save(
            Transaction(
                userId        = userId,
                amount        = dto.amount,
                categoryId    = categoryId,
                subcategoryId = subcategoryId,
                cardId        = cardId,
                toCardId      = toCardId,
                brandId       = brandId,
                locationId    = locationId,
                date          = dto.date,
                description   = dto.description,
                type          = dto.type,
                currency      = dto.currency,
                clientUuid    = dto.clientUuid,
                syncedAt      = Instant.now(),
            )
        )

        eventPublisher.publishEvent(TransactionCreatedEvent(transaction))

        return TransactionDto(
            id              = transaction.id,
            userId          = transaction.userId,
            amount          = transaction.amount,
            categoryName    = dto.categoryName,
            subcategoryName = dto.subcategoryName,
            cardName        = dto.cardName,
            toCardName      = dto.toCardName,
            brandName       = dto.brandName,
            locationName    = dto.locationName,
            date            = transaction.date,
            description     = transaction.description,
            type            = transaction.type,
            currency        = transaction.currency,
            clientUuid      = transaction.clientUuid,
            createdAt       = transaction.createdAt,
        )
    }

    @Transactional
    fun update(id: UUID, dto: UpdateTransactionDto, userId: UUID): TransactionDto? {
        val existing = repo.findById(id).orElse(null) ?: return null
        if (existing.userId != userId) return null

        val categoryId = dto.categoryName?.let {
            categoryRepo.findByUserOrDefaultAndName(userId, it).firstOrNull()?.id
        }
        val subcategoryId = dto.subcategoryName?.let { name ->
            categoryId?.let { catId ->
                subcategoryRepo.findByCategoryIdAndIsArchivedFalseAndName(catId, name)?.id
            }
        }
        val cardId      = dto.cardName?.let     { cardRepo.findByUserIdAndIsArchivedFalseAndName(userId, it)?.id }
        val toCardId    = dto.toCardName?.let   { cardRepo.findByUserIdAndIsArchivedFalseAndName(userId, it)?.id }
        val brandId     = dto.brandName?.let    { brandRepo.findByUserOrDefaultAndName(userId, it).firstOrNull()?.id }
        val locationId  = dto.locationName?.let { locationRepo.findByUserIdAndName(userId, it)?.id }

        val updated = repo.save(
            Transaction(
                id            = existing.id,
                userId        = existing.userId,
                amount        = dto.amount,
                categoryId    = categoryId,
                subcategoryId = subcategoryId,
                cardId        = cardId,
                toCardId      = toCardId,
                brandId       = brandId,
                locationId    = locationId,
                date          = dto.date,
                description   = dto.description,
                type          = dto.type,
                currency      = dto.currency,
                clientUuid    = existing.clientUuid,
                syncedAt      = existing.syncedAt,
                createdAt     = existing.createdAt,
                updatedAt     = java.time.Instant.now(),
            )
        )

        return TransactionDto(
            id              = updated.id,
            userId          = updated.userId,
            amount          = updated.amount,
            categoryName    = dto.categoryName,
            subcategoryName = dto.subcategoryName,
            cardName        = dto.cardName,
            toCardName      = dto.toCardName,
            brandName       = dto.brandName,
            locationName    = dto.locationName,
            date            = updated.date,
            description     = updated.description,
            type            = updated.type,
            currency        = updated.currency,
            clientUuid      = updated.clientUuid,
            createdAt       = updated.createdAt,
        )
    }

    @Transactional
    fun delete(id: UUID, userId: UUID): Boolean {
        val tx = repo.findById(id).orElse(null) ?: return false
        if (tx.userId != userId) return false
        repo.deleteById(id)
        return true
    }

    private fun enrichSingle(tx: Transaction, userId: UUID): TransactionDto {
        val categoryIds    = listOfNotNull(tx.categoryId).toSet()
        val subcategoryIds = listOfNotNull(tx.subcategoryId).toSet()
        val cardIds        = listOfNotNull(tx.cardId, tx.toCardId).toSet()
        val brandIds       = listOfNotNull(tx.brandId).toSet()
        val locationIds    = listOfNotNull(tx.locationId).toSet()

        val categoryNames    = if (categoryIds.isEmpty()) emptyMap()
                              else categoryRepo.findAllById(categoryIds).associate { it.id to it.name }
        val subcategoryNames = if (subcategoryIds.isEmpty()) emptyMap()
                              else subcategoryRepo.findAllById(subcategoryIds).associate { it.id to it.name }
        val cardNames        = if (cardIds.isEmpty()) emptyMap()
                              else cardRepo.findAllById(cardIds).associate { it.id to it.name }
        val brandNames       = if (brandIds.isEmpty()) emptyMap()
                              else brandRepo.findAllById(brandIds).associate { it.id to it.name }
        val locationNames    = if (locationIds.isEmpty()) emptyMap()
                              else locationRepo.findAllById(locationIds).associate { it.id to it.name }

        return TransactionDto(
            id              = tx.id,
            userId          = tx.userId,
            amount          = tx.amount,
            categoryName    = tx.categoryId?.let { categoryNames[it] },
            subcategoryName = tx.subcategoryId?.let { subcategoryNames[it] },
            cardName        = tx.cardId?.let { cardNames[it] },
            toCardName      = tx.toCardId?.let { cardNames[it] },
            brandName       = tx.brandId?.let { brandNames[it] },
            locationName    = tx.locationId?.let { locationNames[it] },
            date            = tx.date,
            description     = tx.description,
            type            = tx.type,
            currency        = tx.currency,
            clientUuid      = tx.clientUuid,
            createdAt       = tx.createdAt,
        )
    }
}
