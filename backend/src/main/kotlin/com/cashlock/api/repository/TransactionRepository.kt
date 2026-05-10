package com.cashlock.api.repository

import com.cashlock.api.model.Transaction
import com.cashlock.api.model.TransactionType
import com.cashlock.api.model.analytics.DaySumProjection
import com.cashlock.api.model.analytics.GroupSumProjection
import com.cashlock.api.model.analytics.MonthlySpendProjection
import org.springframework.data.domain.Page
import org.springframework.data.domain.Pageable
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.data.jpa.repository.Query
import org.springframework.data.repository.query.Param
import java.math.BigDecimal
import java.time.LocalDate
import java.util.UUID

interface TransactionRepository : JpaRepository<Transaction, UUID> {

    fun findByUserIdOrderByDateDesc(userId: UUID, pageable: Pageable): Page<Transaction>

    fun findByUserIdAndDateBetweenOrderByDateDesc(
        userId: UUID,
        from: LocalDate,
        to: LocalDate,
        pageable: Pageable
    ): Page<Transaction>

    fun existsByClientUuidAndUserId(clientUuid: UUID, userId: UUID): Boolean

    fun findByClientUuidAndUserId(clientUuid: UUID, userId: UUID): Transaction?

    @Query("""
        SELECT COALESCE(SUM(t.amount), 0)
        FROM Transaction t
        WHERE t.userId = :userId
          AND t.date BETWEEN :from AND :to
          AND t.type = :type
          AND (:cardId IS NULL OR t.cardId = :cardId)
          AND NOT EXISTS (
              SELECT 1 FROM Category c WHERE c.id = t.categoryId AND c.excludeFromAnalytics = true
          )
          AND NOT EXISTS (
              SELECT 1 FROM Subcategory s WHERE s.id = t.subcategoryId AND s.excludeFromAnalytics = true
          )
    """)
    fun sumForPeriod(
        @Param("userId") userId: UUID,
        @Param("from") from: LocalDate,
        @Param("to") to: LocalDate,
        @Param("type") type: TransactionType,
        @Param("cardId") cardId: UUID?
    ): BigDecimal

    @Query("""
        SELECT t.date as date, SUM(t.amount) as total
        FROM Transaction t
        WHERE t.userId = :userId
          AND t.date BETWEEN :from AND :to
          AND t.type = :type
          AND (:cardId IS NULL OR t.cardId = :cardId)
          AND NOT EXISTS (
              SELECT 1 FROM Category c WHERE c.id = t.categoryId AND c.excludeFromAnalytics = true
          )
          AND NOT EXISTS (
              SELECT 1 FROM Subcategory s WHERE s.id = t.subcategoryId AND s.excludeFromAnalytics = true
          )
        GROUP BY t.date
        ORDER BY t.date
    """)
    fun sumByDayForPeriod(
        @Param("userId") userId: UUID,
        @Param("from") from: LocalDate,
        @Param("to") to: LocalDate,
        @Param("type") type: TransactionType,
        @Param("cardId") cardId: UUID?
    ): List<DaySumProjection>

    @Query("""
        SELECT t.categoryId as id, SUM(t.amount) as total
        FROM Transaction t
        WHERE t.userId = :userId
          AND t.date BETWEEN :from AND :to
          AND t.type = :type
          AND (:cardId IS NULL OR t.cardId = :cardId)
          AND NOT EXISTS (
              SELECT 1 FROM Category c WHERE c.id = t.categoryId AND c.excludeFromAnalytics = true
          )
          AND NOT EXISTS (
              SELECT 1 FROM Subcategory s WHERE s.id = t.subcategoryId AND s.excludeFromAnalytics = true
          )
        GROUP BY t.categoryId
    """)
    fun sumByCategoryForPeriod(
        @Param("userId") userId: UUID,
        @Param("from") from: LocalDate,
        @Param("to") to: LocalDate,
        @Param("type") type: TransactionType,
        @Param("cardId") cardId: UUID?
    ): List<GroupSumProjection>

    @Query("""
        SELECT t.subcategoryId as id, SUM(t.amount) as total
        FROM Transaction t
        WHERE t.userId = :userId
          AND t.date BETWEEN :from AND :to
          AND t.type = :type
          AND (:cardId IS NULL OR t.cardId = :cardId)
          AND NOT EXISTS (
              SELECT 1 FROM Category c WHERE c.id = t.categoryId AND c.excludeFromAnalytics = true
          )
          AND NOT EXISTS (
              SELECT 1 FROM Subcategory s WHERE s.id = t.subcategoryId AND s.excludeFromAnalytics = true
          )
        GROUP BY t.subcategoryId
    """)
    fun sumBySubcategoryForPeriod(
        @Param("userId") userId: UUID,
        @Param("from") from: LocalDate,
        @Param("to") to: LocalDate,
        @Param("type") type: TransactionType,
        @Param("cardId") cardId: UUID?
    ): List<GroupSumProjection>

    @Query("""
        SELECT t.brandId as id, SUM(t.amount) as total
        FROM Transaction t
        WHERE t.userId = :userId
          AND t.date BETWEEN :from AND :to
          AND t.type = :type
          AND (:cardId IS NULL OR t.cardId = :cardId)
          AND NOT EXISTS (
              SELECT 1 FROM Category c WHERE c.id = t.categoryId AND c.excludeFromAnalytics = true
          )
          AND NOT EXISTS (
              SELECT 1 FROM Subcategory s WHERE s.id = t.subcategoryId AND s.excludeFromAnalytics = true
          )
        GROUP BY t.brandId
    """)
    fun sumByBrandForPeriod(
        @Param("userId") userId: UUID,
        @Param("from") from: LocalDate,
        @Param("to") to: LocalDate,
        @Param("type") type: TransactionType,
        @Param("cardId") cardId: UUID?
    ): List<GroupSumProjection>

    @Query("""
        SELECT YEAR(t.date) as year, MONTH(t.date) as month, COALESCE(SUM(t.amount), 0) as total
        FROM Transaction t
        WHERE t.userId = :userId
          AND t.categoryId = :categoryId
          AND t.type = 'EXPENSE'
          AND t.date BETWEEN :from AND :to
        GROUP BY YEAR(t.date), MONTH(t.date)
    """)
    fun sumByCategoryMonthly(
        @Param("userId") userId: UUID,
        @Param("categoryId") categoryId: UUID,
        @Param("from") from: LocalDate,
        @Param("to") to: LocalDate,
    ): List<MonthlySpendProjection>

    @Query("""
        SELECT YEAR(t.date) as year, MONTH(t.date) as month, COALESCE(SUM(t.amount), 0) as total
        FROM Transaction t
        WHERE t.userId = :userId
          AND t.subcategoryId = :subcategoryId
          AND t.type = 'EXPENSE'
          AND t.date BETWEEN :from AND :to
        GROUP BY YEAR(t.date), MONTH(t.date)
    """)
    fun sumBySubcategoryMonthly(
        @Param("userId") userId: UUID,
        @Param("subcategoryId") subcategoryId: UUID,
        @Param("from") from: LocalDate,
        @Param("to") to: LocalDate,
    ): List<MonthlySpendProjection>

    @Query("""
        SELECT t FROM Transaction t
        WHERE t.userId = :userId
          AND t.date BETWEEN :from AND :to
          AND t.type = :type
          AND (:cardId IS NULL OR t.cardId = :cardId)
          AND NOT EXISTS (
              SELECT 1 FROM Category c WHERE c.id = t.categoryId AND c.excludeFromAnalytics = true
          )
          AND NOT EXISTS (
              SELECT 1 FROM Subcategory s WHERE s.id = t.subcategoryId AND s.excludeFromAnalytics = true
          )
        ORDER BY t.amount DESC
    """)
    fun findTopByAmountForPeriod(
        @Param("userId") userId: UUID,
        @Param("from") from: LocalDate,
        @Param("to") to: LocalDate,
        @Param("type") type: TransactionType,
        @Param("cardId") cardId: UUID?,
        pageable: Pageable
    ): List<Transaction>
}
