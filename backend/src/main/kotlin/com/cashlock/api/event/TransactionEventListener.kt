package com.cashlock.api.event

import org.slf4j.LoggerFactory
import org.springframework.context.event.EventListener
import org.springframework.scheduling.annotation.Async
import org.springframework.stereotype.Component

/**
 * Async hook for side effects after a transaction is created (exports, notifications).
 *
 * Audit logging isn't done here: the `trg_audit_transaction` Postgres trigger records
 * every insert, update and delete, including writes that don't go through this API.
 * Log IDs only, never amounts or descriptions.
 */
@Component
class TransactionEventListener {

    private val log = LoggerFactory.getLogger(TransactionEventListener::class.java)

    @Async
    @EventListener
    fun handleTransactionCreated(event: TransactionCreatedEvent) {
        log.debug("Transaction {} created for user {}", event.transaction.id, event.transaction.userId)
    }
}
