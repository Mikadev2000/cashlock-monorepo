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
import java.time.LocalDate
import java.util.UUID

@Service
class TransactionService(
    private val repo: TransactionRepository,
    private val categoryRepo: CategoryRepository,
    private val subcategoryRepo: SubcategoryRepository,
    private val cardRepo: CardRepository,
    private val brandRepo: BrandRepository,
    private val locationRepo: LocationRepository,
    private val ownership: OwnershipGuard,
    private val eventPublisher: ApplicationEventPublisher
) {

    fun findByUser(userId: UUID, page: Int, size: Int): Page<TransactionDto> {
        val txPage = repo.findByUserIdOrderByDateDescCreatedAtDescIdDesc(userId, PageRequest.of(page, size))
        return hydrate(txPage)
    }

    fun findByUser(
        userId: UUID,
        from: LocalDate,
        to: LocalDate,
        page: Int,
        size: Int
    ): Page<TransactionDto> {
        val txPage = repo.findByUserIdAndDateBetweenOrderByDateDescCreatedAtDescIdDesc(
            userId, from, to, PageRequest.of(page, size)
        )
        return hydrate(txPage)
    }

    @Transactional
    fun create(dto: CreateTransactionDto, userId: UUID): TransactionDto {
        if (dto.clientUuid != null && repo.existsByClientUuidAndUserId(dto.clientUuid, userId)) {
            return enrichSingle(repo.findByClientUuidAndUserId(dto.clientUuid, userId)!!)
        }

        val categoryId = dto.categoryName?.let {
            categoryRepo.findByUserOrDefaultAndName(userId, it).firstOrNull()?.id
        }
        val subcategoryId = dto.subcategoryName?.let { name ->
            categoryId?.let { catId ->
                subcategoryRepo.findVisibleByCategoryIdAndName(catId, name, userId)?.id
            }
        }
        val card        = dto.cardName?.let     { cardRepo.findByUserIdAndIsArchivedFalseAndName(userId, it) }
        val toCard      = dto.toCardName?.let   { cardRepo.findByUserIdAndIsArchivedFalseAndName(userId, it) }
        val brandId     = dto.brandName?.let    { brandRepo.findByUserOrDefaultAndName(userId, it).firstOrNull()?.id }
        val locationId  = dto.locationName?.let { locationRepo.findByUserIdAndName(userId, it)?.id }

        // Card-derived accounts are already the caller's; explicit IDs must be checked.
        dto.accountId?.let   { ownership.ownedAccount(userId, it) }
        dto.toAccountId?.let { ownership.ownedAccount(userId, it) }
        val accountId   = dto.accountId ?: card?.accountId
        val toAccountId = dto.toAccountId ?: toCard?.accountId

        val transaction = repo.save(
            Transaction(
                userId        = userId,
                amount        = dto.amount,
                categoryId    = categoryId,
                subcategoryId = subcategoryId,
                cardId        = card?.id,
                toCardId      = toCard?.id,
                brandId       = brandId,
                locationId    = locationId,
                date          = dto.date,
                description   = dto.description,
                type          = dto.type,
                currency      = dto.currency,
                clientUuid    = dto.clientUuid,
                syncedAt      = Instant.now(),
                accountId     = accountId,
                toAccountId   = toAccountId,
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
            accountId       = transaction.accountId,
            toAccountId     = transaction.toAccountId,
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
                subcategoryRepo.findVisibleByCategoryIdAndName(catId, name, userId)?.id
            }
        }
        val card        = dto.cardName?.let     { cardRepo.findByUserIdAndIsArchivedFalseAndName(userId, it) }
        val toCard      = dto.toCardName?.let   { cardRepo.findByUserIdAndIsArchivedFalseAndName(userId, it) }
        val brandId     = dto.brandName?.let    { brandRepo.findByUserOrDefaultAndName(userId, it).firstOrNull()?.id }
        val locationId  = dto.locationName?.let { locationRepo.findByUserIdAndName(userId, it)?.id }

        // Card-derived accounts are already the caller's; explicit IDs must be checked.
        dto.accountId?.let   { ownership.ownedAccount(userId, it) }
        dto.toAccountId?.let { ownership.ownedAccount(userId, it) }
        val accountId   = dto.accountId ?: card?.accountId
        val toAccountId = dto.toAccountId ?: toCard?.accountId

        val updated = repo.save(
            Transaction(
                id            = existing.id,
                userId        = existing.userId,
                amount        = dto.amount,
                categoryId    = categoryId,
                subcategoryId = subcategoryId,
                cardId        = card?.id,
                toCardId      = toCard?.id,
                brandId       = brandId,
                locationId    = locationId,
                date          = dto.date,
                description   = dto.description,
                type          = dto.type,
                currency      = dto.currency,
                clientUuid    = existing.clientUuid,
                syncedAt      = existing.syncedAt,
                createdAt     = existing.createdAt,
                updatedAt     = Instant.now(),
                accountId     = accountId,
                toAccountId   = toAccountId,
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
            accountId       = updated.accountId,
            toAccountId     = updated.toAccountId,
        )
    }

    @Transactional
    fun delete(id: UUID, userId: UUID): Boolean {
        val tx = repo.findById(id).orElse(null) ?: return false
        if (tx.userId != userId) return false
        repo.deleteById(id)
        return true
    }

    private fun hydrate(txPage: Page<Transaction>): Page<TransactionDto> {
        val names = nameLookups(txPage.content)
        return txPage.map { it.toDto(names) }
    }

    private fun enrichSingle(tx: Transaction): TransactionDto {
        return tx.toDto(nameLookups(listOf(tx)))
    }

    private data class NameLookups(
        val categories: Map<UUID, String>,
        val subcategories: Map<UUID, String>,
        val cards: Map<UUID, String>,
        val brands: Map<UUID, String>,
        val locations: Map<UUID, String>,
    )

    private fun nameLookups(txs: List<Transaction>): NameLookups {
        val categoryIds    = txs.mapNotNull { it.categoryId }.toSet()
        val subcategoryIds = txs.mapNotNull { it.subcategoryId }.toSet()
        val cardIds        = (txs.mapNotNull { it.cardId } + txs.mapNotNull { it.toCardId }).toSet()
        val brandIds       = txs.mapNotNull { it.brandId }.toSet()
        val locationIds    = txs.mapNotNull { it.locationId }.toSet()

        return NameLookups(
            categories    = if (categoryIds.isEmpty()) emptyMap()
                            else categoryRepo.findAllById(categoryIds).associate { it.id to it.name },
            subcategories = if (subcategoryIds.isEmpty()) emptyMap()
                            else subcategoryRepo.findAllById(subcategoryIds).associate { it.id to it.name },
            cards         = if (cardIds.isEmpty()) emptyMap()
                            else cardRepo.findAllById(cardIds).associate { it.id to it.name },
            brands        = if (brandIds.isEmpty()) emptyMap()
                            else brandRepo.findAllById(brandIds).associate { it.id to it.name },
            locations     = if (locationIds.isEmpty()) emptyMap()
                            else locationRepo.findAllById(locationIds).associate { it.id to it.name },
        )
    }

    private fun Transaction.toDto(names: NameLookups): TransactionDto = TransactionDto(
        id              = id,
        userId          = userId,
        amount          = amount,
        categoryName    = categoryId?.let { names.categories[it] },
        subcategoryName = subcategoryId?.let { names.subcategories[it] },
        cardName        = cardId?.let { names.cards[it] },
        toCardName      = toCardId?.let { names.cards[it] },
        brandName       = brandId?.let { names.brands[it] },
        locationName    = locationId?.let { names.locations[it] },
        date            = date,
        description     = description,
        type            = type,
        currency        = currency,
        clientUuid      = clientUuid,
        createdAt       = createdAt,
        accountId       = accountId,
        toAccountId     = toAccountId,
    )
}
