package com.cashlock.api.repository

import com.cashlock.api.model.Transaction
import com.cashlock.api.model.TransactionType
import com.cashlock.api.model.analytics.DaySumProjection
import com.cashlock.api.model.analytics.GroupSumProjection
import com.cashlock.api.model.analytics.LastDateProjection
import com.cashlock.api.model.analytics.MonthlySpendProjection
import com.cashlock.api.model.analytics.YearSumProjection
import org.springframework.data.domain.Page
import org.springframework.data.domain.Pageable
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.data.jpa.repository.Query
import org.springframework.data.repository.query.Param
import java.math.BigDecimal
import java.time.LocalDate
import java.util.UUID

interface TransactionRepository : JpaRepository<Transaction, UUID> {

    fun findByUserIdOrderByDateDescCreatedAtDescIdDesc(userId: UUID, pageable: Pageable): Page<Transaction>

    fun findByUserIdAndDateBetweenOrderByDateDescCreatedAtDescIdDesc(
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
          AND (:accountId IS NULL OR t.accountId = :accountId)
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
        @Param("cardId") cardId: UUID?,
        @Param("accountId") accountId: UUID? = null,
    ): BigDecimal

    @Query("""
        SELECT t.date as date, SUM(t.amount) as total
        FROM Transaction t
        WHERE t.userId = :userId
          AND t.date BETWEEN :from AND :to
          AND t.type = :type
          AND (:cardId IS NULL OR t.cardId = :cardId)
          AND (:accountId IS NULL OR t.accountId = :accountId)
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
        @Param("cardId") cardId: UUID?,
        @Param("accountId") accountId: UUID? = null,
    ): List<DaySumProjection>

    @Query("""
        SELECT YEAR(t.date) as year, SUM(t.amount) as total
        FROM Transaction t
        WHERE t.userId = :userId
          AND t.date BETWEEN :from AND :to
          AND t.type = :type
          AND (:cardId IS NULL OR t.cardId = :cardId)
          AND (:accountId IS NULL OR t.accountId = :accountId)
          AND NOT EXISTS (
              SELECT 1 FROM Category c WHERE c.id = t.categoryId AND c.excludeFromAnalytics = true
          )
          AND NOT EXISTS (
              SELECT 1 FROM Subcategory s WHERE s.id = t.subcategoryId AND s.excludeFromAnalytics = true
          )
        GROUP BY YEAR(t.date)
        ORDER BY YEAR(t.date)
    """)
    fun sumByYearForPeriod(
        @Param("userId") userId: UUID,
        @Param("from") from: LocalDate,
        @Param("to") to: LocalDate,
        @Param("type") type: TransactionType,
        @Param("cardId") cardId: UUID?,
        @Param("accountId") accountId: UUID? = null,
    ): List<YearSumProjection>

    @Query("""
        SELECT t.categoryId as id, SUM(t.amount) as total
        FROM Transaction t
        WHERE t.userId = :userId
          AND t.date BETWEEN :from AND :to
          AND t.type = :type
          AND (:cardId IS NULL OR t.cardId = :cardId)
          AND (:accountId IS NULL OR t.accountId = :accountId)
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
        @Param("cardId") cardId: UUID?,
        @Param("accountId") accountId: UUID? = null,
    ): List<GroupSumProjection>

    @Query("""
        SELECT t.subcategoryId as id, SUM(t.amount) as total
        FROM Transaction t
        WHERE t.userId = :userId
          AND t.date BETWEEN :from AND :to
          AND t.type = :type
          AND (:cardId IS NULL OR t.cardId = :cardId)
          AND (:accountId IS NULL OR t.accountId = :accountId)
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
        @Param("cardId") cardId: UUID?,
        @Param("accountId") accountId: UUID? = null,
    ): List<GroupSumProjection>

    @Query("""
        SELECT t.brandId as id, SUM(t.amount) as total
        FROM Transaction t
        WHERE t.userId = :userId
          AND t.date BETWEEN :from AND :to
          AND t.type = :type
          AND (:cardId IS NULL OR t.cardId = :cardId)
          AND (:accountId IS NULL OR t.accountId = :accountId)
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
        @Param("cardId") cardId: UUID?,
        @Param("accountId") accountId: UUID? = null,
    ): List<GroupSumProjection>

    @Query("""
        SELECT t.cardId as id, SUM(t.amount) as total
        FROM Transaction t
        WHERE t.userId = :userId
          AND t.date BETWEEN :from AND :to
          AND t.type = :type
          AND (:cardId IS NULL OR t.cardId = :cardId)
          AND (:accountId IS NULL OR t.accountId = :accountId)
          AND NOT EXISTS (
              SELECT 1 FROM Category c WHERE c.id = t.categoryId AND c.excludeFromAnalytics = true
          )
          AND NOT EXISTS (
              SELECT 1 FROM Subcategory s WHERE s.id = t.subcategoryId AND s.excludeFromAnalytics = true
          )
        GROUP BY t.cardId
    """)
    fun sumByCardForPeriod(
        @Param("userId") userId: UUID,
        @Param("from") from: LocalDate,
        @Param("to") to: LocalDate,
        @Param("type") type: TransactionType,
        @Param("cardId") cardId: UUID?,
        @Param("accountId") accountId: UUID? = null,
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
        SELECT COALESCE(SUM(t.amount), 0)
        FROM Transaction t
        WHERE t.userId = :userId
          AND t.accountId = :accountId
          AND t.date BETWEEN :from AND :to
          AND t.type = :type
    """)
    fun sumByAccountForPeriod(
        @Param("userId") userId: UUID,
        @Param("accountId") accountId: UUID,
        @Param("from") from: LocalDate,
        @Param("to") to: LocalDate,
        @Param("type") type: TransactionType,
    ): BigDecimal

    @Query("""
        SELECT t.date as date, SUM(t.amount) as total
        FROM Transaction t
        WHERE t.userId = :userId
          AND t.accountId = :accountId
          AND t.date BETWEEN :from AND :to
          AND t.type = :type
        GROUP BY t.date
        ORDER BY t.date
    """)
    fun sumByAccountByDay(
        @Param("userId") userId: UUID,
        @Param("accountId") accountId: UUID,
        @Param("from") from: LocalDate,
        @Param("to") to: LocalDate,
        @Param("type") type: TransactionType,
    ): List<DaySumProjection>

    @Query("""
        SELECT COALESCE(SUM(t.amount), 0)
        FROM Transaction t
        WHERE t.userId = :userId
          AND t.accountId IN :accountIds
          AND t.date BETWEEN :from AND :to
          AND t.type = :type
    """)
    fun sumBySavingsAccountsForPeriod(
        @Param("userId") userId: UUID,
        @Param("accountIds") accountIds: Collection<UUID>,
        @Param("from") from: LocalDate,
        @Param("to") to: LocalDate,
        @Param("type") type: TransactionType,
    ): BigDecimal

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
          AND (:accountId IS NULL OR t.accountId = :accountId)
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
        pageable: Pageable,
        @Param("accountId") accountId: UUID? = null,
    ): List<Transaction>

    @Query("""
        SELECT t.categoryId as id, MAX(t.date) as lastDate
        FROM Transaction t
        WHERE t.userId = :userId
          AND t.categoryId IN :ids
          AND t.type = 'EXPENSE'
          AND t.date <= :today
        GROUP BY t.categoryId
    """)
    fun lastExpenseDateByCategory(
        @Param("userId") userId: UUID,
        @Param("ids") ids: Collection<UUID>,
        @Param("today") today: LocalDate,
    ): List<LastDateProjection>

    @Query("""
        SELECT t.subcategoryId as id, MAX(t.date) as lastDate
        FROM Transaction t
        WHERE t.userId = :userId
          AND t.subcategoryId IN :ids
          AND t.type = 'EXPENSE'
          AND t.date <= :today
        GROUP BY t.subcategoryId
    """)
    fun lastExpenseDateBySubcategory(
        @Param("userId") userId: UUID,
        @Param("ids") ids: Collection<UUID>,
        @Param("today") today: LocalDate,
    ): List<LastDateProjection>

    @Query("""
        SELECT t.brandId as id, MAX(t.date) as lastDate
        FROM Transaction t
        WHERE t.userId = :userId
          AND t.brandId IN :ids
          AND t.type = 'EXPENSE'
          AND t.date <= :today
        GROUP BY t.brandId
    """)
    fun lastExpenseDateByBrand(
        @Param("userId") userId: UUID,
        @Param("ids") ids: Collection<UUID>,
        @Param("today") today: LocalDate,
    ): List<LastDateProjection>
}
