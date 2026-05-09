package com.cashlock.api.service

import com.cashlock.api.model.Budget
import com.cashlock.api.model.BudgetDto
import com.cashlock.api.model.CreateBudgetDto
import com.cashlock.api.model.UpdateBudgetDto
import com.cashlock.api.model.toDto
import com.cashlock.api.repository.BudgetRepository
import com.cashlock.api.repository.CategoryRepository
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
    private val txRepo: TransactionRepository,
) {

    fun listForMonth(userId: UUID, year: Int, month: Int): List<BudgetDto> {
        val budgets = budgetRepo.findByUserId(userId)
        if (budgets.isEmpty()) return emptyList()

        val categoryIds = budgets.map { it.categoryId }.toSet()
        val categories = categoryRepo.findAllById(categoryIds).associateBy { it.id }

        return budgets.mapNotNull { budget ->
            val category = categories[budget.categoryId] ?: return@mapNotNull null
            val result = computeRollover(budget, userId, year, month)
            budget.toDto(category, result.effectiveAmount, result.spent, result.rolloverBalance)
        }
    }

    fun statusForCategory(userId: UUID, categoryId: UUID, year: Int, month: Int): BudgetDto? {
        val budget = budgetRepo.findByUserIdAndCategoryId(userId, categoryId) ?: return null
        val category = categoryRepo.findById(budget.categoryId).orElse(null) ?: return null
        val result = computeRollover(budget, userId, year, month)
        return budget.toDto(category, result.effectiveAmount, result.spent, result.rolloverBalance)
    }

    fun create(dto: CreateBudgetDto, userId: UUID): BudgetDto? {
        if (budgetRepo.existsByUserIdAndCategoryId(userId, dto.categoryId)) return null
        val category = categoryRepo.findById(dto.categoryId).orElse(null) ?: return null
        val budget = budgetRepo.save(Budget(
            userId = userId,
            categoryId = dto.categoryId,
            amount = dto.amount,
            rollover = dto.rollover,
            rolloverCap = dto.rolloverCap,
            startDate = LocalDate.now().withDayOfMonth(1),
        ))
        val result = computeRollover(budget, userId, LocalDate.now().year, LocalDate.now().monthValue)
        return budget.toDto(category, result.effectiveAmount, result.spent, result.rolloverBalance)
    }

    fun update(id: UUID, dto: UpdateBudgetDto, userId: UUID): BudgetDto? {
        val existing = budgetRepo.findById(id).orElse(null) ?: return null
        if (existing.userId != userId) return null
        val category = categoryRepo.findById(existing.categoryId).orElse(null) ?: return null

        val updated = budgetRepo.save(Budget(
            id = existing.id,
            userId = existing.userId,
            categoryId = existing.categoryId,
            amount = dto.amount,
            rollover = dto.rollover,
            rolloverCap = dto.rolloverCap,
            startDate = existing.startDate,
        ))
        val today = LocalDate.now()
        val result = computeRollover(updated, userId, today.year, today.monthValue)
        return updated.toDto(category, result.effectiveAmount, result.spent, result.rolloverBalance)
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

    private fun computeRollover(budget: Budget, userId: UUID, year: Int, month: Int): RolloverResult {
        val targetYm = YearMonth.of(year, month)
        val startYm = YearMonth.from(budget.startDate)

        if (targetYm < startYm) {
            return RolloverResult(budget.amount, BigDecimal.ZERO, BigDecimal.ZERO)
        }

        val from = startYm.atDay(1)
        val to = targetYm.atEndOfMonth()
        val spendMap = txRepo.sumByCategoryMonthly(userId, budget.categoryId, from, to)
            .associate { YearMonth.of(it.year, it.month) to it.total }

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
