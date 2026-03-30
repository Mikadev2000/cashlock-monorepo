package com.cashlock.api.event

import com.cashlock.api.model.AuditLog
import com.cashlock.api.repository.AuditLogRepository
import org.springframework.context.event.EventListener
import org.springframework.scheduling.annotation.Async
import org.springframework.stereotype.Component

@Component
class TransactionEventListener(private val auditRepo: AuditLogRepository) {

    @Async
    @EventListener
    fun handleTransactionCreated(event: TransactionCreatedEvent) {
        // Runs in a thread pool after the API has already responded to the client
        auditRepo.save(
            AuditLog(
                userId = event.transaction.userId,
                entityType = "TRANSACTION",
                entityId = event.transaction.id,
                action = "CREATED",
                payload = event.transaction.toString()
            )
        )
    }
}
