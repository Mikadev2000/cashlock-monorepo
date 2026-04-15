package com.cashlock.api.repository

import com.cashlock.api.model.CategorySumProjection
import com.cashlock.api.model.Transaction
import org.springframework.data.domain.Page
import org.springframework.data.domain.Pageable
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.data.jpa.repository.Query
import org.springframework.data.repository.query.Param
import java.time.LocalDate
import java.util.UUID

interface TransactionRepository : JpaRepository<Transaction, UUID> {

    // Spring generates: SELECT * FROM transactions WHERE user_id = ? ORDER BY date DESC
    fun findByUserIdOrderByDateDesc(userId: UUID, pageable: Pageable): Page<Transaction>

    fun existsByClientUuidAndUserId(clientUuid: UUID, userId: UUID): Boolean

    fun findByClientUuidAndUserId(clientUuid: UUID, userId: UUID): Transaction?

    @Query("""
        SELECT t.categoryId as categoryId, SUM(t.amount) as total
        FROM Transaction t
        WHERE t.userId = :userId
        AND t.date BETWEEN :from AND :to
        GROUP BY t.categoryId
    """)
    fun sumByCategoryForPeriod(
        @Param("userId") userId: UUID,
        @Param("from") from: LocalDate,
        @Param("to") to: LocalDate
    ): List<CategorySumProjection>
}
