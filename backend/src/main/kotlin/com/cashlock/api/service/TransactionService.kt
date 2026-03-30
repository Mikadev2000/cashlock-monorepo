package com.cashlock.api.service

import com.cashlock.api.event.TransactionCreatedEvent
import com.cashlock.api.model.CreateTransactionDto
import com.cashlock.api.model.TransactionDto
import com.cashlock.api.model.toDto
import com.cashlock.api.model.toEntity
import com.cashlock.api.repository.TransactionRepository
import org.springframework.context.ApplicationEventPublisher
import org.springframework.data.domain.Page
import org.springframework.data.domain.PageRequest
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import java.util.UUID

@Service
class TransactionService(
    private val repo: TransactionRepository,
    private val eventPublisher: ApplicationEventPublisher
) {

    fun findByUser(userId: UUID, page: Int, size: Int): Page<TransactionDto> {
        val pageable = PageRequest.of(page, size)
        return repo.findByUserIdOrderByDateDesc(userId, pageable).map { it.toDto() }
    }

    @Transactional
    fun create(dto: CreateTransactionDto, userId: UUID): TransactionDto {
        // Idempotency: if client_uuid already exists, return the existing transaction
        if (dto.clientUuid != null && repo.existsByClientUuid(dto.clientUuid)) {
            return repo.findByClientUuid(dto.clientUuid)!!.toDto()
        }

        val transaction = repo.save(dto.toEntity(userId))

        // Publishes async event — listeners run after this method returns
        eventPublisher.publishEvent(TransactionCreatedEvent(transaction))

        return transaction.toDto()
    }
}
