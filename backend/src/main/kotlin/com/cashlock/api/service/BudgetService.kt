package com.cashlock.api.service

import com.cashlock.api.model.Budget
import com.cashlock.api.model.BudgetDto
import com.cashlock.api.model.Category
import com.cashlock.api.model.CreateBudgetDto
import com.cashlock.api.model.Subcategory
import com.cashlock.api.model.UpdateBudgetDto
import com.cashlock.api.model.toDto
import com.cashlock.api.repository.BudgetRepository
import com.cashlock.api.repository.CategoryRepository
import com.cashlock.api.repository.SubcategoryRepository
import com.cashlock.api.repository.TransactionRepository
import org.springframework.stereotype.Service
import java.math.BigDecimal
import java.time.LocalDate
import java.time.YearMonth
import java.util.UUID

@Service
class BudgetService(
    private val budgetRepo: BudgetRepository,
    private val categoryRepo: CategoryRepository,
    private val subcategoryRepo: SubcategoryRepository,
    private val txRepo: TransactionRepository,
) {

    fun listForMonth(userId: UUID, year: Int, month: Int): List<BudgetDto> {
        val budgets = budgetRepo.findByUserId(userId)
        if (budgets.isEmpty()) return emptyList()

        val categoryIds = budgets.mapNotNull { it.categoryId }.toMutableSet()
        val subcategoryIds = budgets.mapNotNull { it.subcategoryId }.toSet()

        val subcategories = if (subcategoryIds.isNotEmpty())
            subcategoryRepo.findAllById(subcategoryIds).associateBy { it.id }
        else emptyMap()

        subcategories.values.forEach { categoryIds += it.categoryId }

        val categories = categoryRepo.findAllById(categoryIds).associateBy { it.id }

        return budgets.mapNotNull { budget ->
            val (category, subcategory) = resolveTargets(budget, categories, subcategories)
                ?: return@mapNotNull null
            val result = computeRollover(budget, userId, year, month)
            budget.toDto(category, subcategory, result.effectiveAmount, result.spent, result.rolloverBalance)
        }
    }

    fun statusForTarget(userId: UUID, categoryId: UUID?, subcategoryId: UUID?, year: Int, month: Int): BudgetDto? {
        return when {
            subcategoryId != null -> {
                val budget = budgetRepo.findByUserIdAndSubcategoryId(userId, subcategoryId) ?: return null
                val subcategory = subcategoryRepo.findById(subcategoryId).orElse(null) ?: return null
                val category = categoryRepo.findById(subcategory.categoryId).orElse(null) ?: return null
                val result = computeRollover(budget, userId, year, month)
                budget.toDto(category, subcategory, result.effectiveAmount, result.spent, result.rolloverBalance)
            }
            categoryId != null -> {
                val budget = budgetRepo.findByUserIdAndCategoryId(userId, categoryId) ?: return null
                val category = categoryRepo.findById(categoryId).orElse(null) ?: return null
                val result = computeRollover(budget, userId, year, month)
                budget.toDto(category, null, result.effectiveAmount, result.spent, result.rolloverBalance)
            }
            else -> null
        }
    }

    fun create(dto: CreateBudgetDto, userId: UUID): BudgetDto? {
        val subcategoryId = dto.subcategoryId
        val categoryId = dto.categoryId

        return when {
            subcategoryId != null -> {
                if (budgetRepo.existsByUserIdAndSubcategoryId(userId, subcategoryId)) return null
                val subcategory = subcategoryRepo.findById(subcategoryId).orElse(null) ?: return null
                val category = categoryRepo.findById(subcategory.categoryId).orElse(null) ?: return null
                val budget = budgetRepo.save(Budget(
                    userId = userId,
                    categoryId = null,
                    subcategoryId = subcategoryId,
                    amount = dto.amount,
                    rollover = dto.rollover,
                    rolloverCap = dto.rolloverCap,
                    startDate = LocalDate.now().withDayOfMonth(1),
                ))
                val result = computeRollover(budget, userId, LocalDate.now().year, LocalDate.now().monthValue)
                budget.toDto(category, subcategory, result.effectiveAmount, result.spent, result.rolloverBalance)
            }
            categoryId != null -> {
                if (budgetRepo.existsByUserIdAndCategoryId(userId, categoryId)) return null
                val category = categoryRepo.findById(categoryId).orElse(null) ?: return null
                val budget = budgetRepo.save(Budget(
                    userId = userId,
                    categoryId = categoryId,
                    subcategoryId = null,
                    amount = dto.amount,
                    rollover = dto.rollover,
                    rolloverCap = dto.rolloverCap,
                    startDate = LocalDate.now().withDayOfMonth(1),
                ))
                val result = computeRollover(budget, userId, LocalDate.now().year, LocalDate.now().monthValue)
                budget.toDto(category, null, result.effectiveAmount, result.spent, result.rolloverBalance)
            }
            else -> null
        }
    }

    fun update(id: UUID, dto: UpdateBudgetDto, userId: UUID): BudgetDto? {
        val existing = budgetRepo.findById(id).orElse(null) ?: return null
        if (existing.userId != userId) return null

        val updated = budgetRepo.save(Budget(
            id = existing.id,
            userId = existing.userId,
            categoryId = existing.categoryId,
            subcategoryId = existing.subcategoryId,
            amount = dto.amount,
            rollover = dto.rollover,
            rolloverCap = dto.rolloverCap,
            startDate = existing.startDate,
        ))

        val subcategoryId = existing.subcategoryId
        val today = LocalDate.now()
        val result = computeRollover(updated, userId, today.year, today.monthValue)

        return if (subcategoryId != null) {
            val subcategory = subcategoryRepo.findById(subcategoryId).orElse(null) ?: return null
            val category = categoryRepo.findById(subcategory.categoryId).orElse(null) ?: return null
            updated.toDto(category, subcategory, result.effectiveAmount, result.spent, result.rolloverBalance)
        } else {
            val category = categoryRepo.findById(existing.categoryId!!).orElse(null) ?: return null
            updated.toDto(category, null, result.effectiveAmount, result.spent, result.rolloverBalance)
        }
    }

    fun delete(id: UUID, userId: UUID): Boolean {
        val existing = budgetRepo.findById(id).orElse(null) ?: return false
        if (existing.userId != userId) return false
        budgetRepo.deleteById(id)
        return true
    }

    private data class RolloverResult(
        val effectiveAmount: BigDecimal,
        val spent: BigDecimal,
        val rolloverBalance: BigDecimal,
    )

    private fun resolveTargets(
        budget: Budget,
        categories: Map<UUID, Category>,
        subcategories: Map<UUID, Subcategory>,
    ): Pair<Category, Subcategory?>? {
        val subcategoryId = budget.subcategoryId
        return if (subcategoryId != null) {
            val subcategory = subcategories[subcategoryId] ?: return null
            val category = categories[subcategory.categoryId] ?: return null
            Pair(category, subcategory)
        } else {
            val category = categories[budget.categoryId] ?: return null
            Pair(category, null)
        }
    }

    private fun computeRollover(budget: Budget, userId: UUID, year: Int, month: Int): RolloverResult {
        val targetYm = YearMonth.of(year, month)
        val startYm = YearMonth.from(budget.startDate)

        if (targetYm < startYm) {
            return RolloverResult(budget.amount, BigDecimal.ZERO, BigDecimal.ZERO)
        }

        val from = startYm.atDay(1)
        val to = targetYm.atEndOfMonth()

        val subcategoryId = budget.subcategoryId
        val spendMap = if (subcategoryId != null) {
            txRepo.sumBySubcategoryMonthly(userId, subcategoryId, from, to)
        } else {
            txRepo.sumByCategoryMonthly(userId, budget.categoryId!!, from, to)
        }.associate { YearMonth.of(it.year, it.month) to it.total }

        var accumulatedRollover = BigDecimal.ZERO
        var cursor = startYm
        while (cursor < targetYm) {
            val effectiveThisMonth = budget.amount + accumulatedRollover
            val spentThisMonth = spendMap[cursor] ?: BigDecimal.ZERO
            val delta = effectiveThisMonth - spentThisMonth
            if (budget.rollover) {
                accumulatedRollover += delta
                val cap = budget.rolloverCap
                if (cap != null && accumulatedRollover > cap) {
                    accumulatedRollover = cap
                }
            }
            cursor = cursor.plusMonths(1)
        }

        return RolloverResult(
            effectiveAmount = budget.amount + accumulatedRollover,
            spent = spendMap[targetYm] ?: BigDecimal.ZERO,
            rolloverBalance = accumulatedRollover,
        )
    }
}
