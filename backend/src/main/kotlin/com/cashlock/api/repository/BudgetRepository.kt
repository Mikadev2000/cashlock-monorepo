package com.cashlock.api.repository

import com.cashlock.api.model.Budget
import org.springframework.data.jpa.repository.JpaRepository
import java.util.UUID

interface BudgetRepository : JpaRepository<Budget, UUID> {

    fun findByUserId(userId: UUID): List<Budget>

    fun findByUserIdAndCategoryId(userId: UUID, categoryId: UUID): Budget?

    fun existsByUserIdAndCategoryId(userId: UUID, categoryId: UUID): Boolean

    fun findByUserIdAndSubcategoryId(userId: UUID, subcategoryId: UUID): Budget?

    fun existsByUserIdAndSubcategoryId(userId: UUID, subcategoryId: UUID): Boolean
}
