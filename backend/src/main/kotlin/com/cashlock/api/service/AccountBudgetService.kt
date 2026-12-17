package com.cashlock.api.service

import com.cashlock.api.model.AccountBudget
import com.cashlock.api.model.AccountBudgetDto
import com.cashlock.api.model.AccountBudgetPeriod
import com.cashlock.api.model.AccountBudgetType
import com.cashlock.api.model.CreateAccountBudgetDto
import com.cashlock.api.model.TransactionType
import com.cashlock.api.model.UpdateAccountBudgetDto
import com.cashlock.api.model.toDto
import com.cashlock.api.repository.AccountBudgetRepository
import com.cashlock.api.repository.AccountRepository
import com.cashlock.api.repository.TransactionRepository
import org.springframework.stereotype.Service
import java.math.BigDecimal
import java.time.LocalDate
import java.time.YearMonth
import java.time.temporal.WeekFields
import java.util.UUID

@Service
class AccountBudgetService(
    private val budgetRepo: AccountBudgetRepository,
    private val accountRepo: AccountRepository,
    private val txRepo: TransactionRepository,
    private val settings: UserSettingsService,
) {

    fun listForPeriod(userId: UUID, year: Int, month: Int): List<AccountBudgetDto> {
        val budgets = budgetRepo.findByUserId(userId)
        if (budgets.isEmpty()) return emptyList()
        val accountIds = budgets.map { it.accountId }.toSet()
        val accounts = accountRepo.findAllById(accountIds).associateBy { it.id }
        val periods = settings.periodsFor(userId)
        return budgets.mapNotNull { budget ->
            val account = accounts[budget.accountId] ?: return@mapNotNull null
            val progress = computeProgress(budget, userId, year, month, periods)
            budget.toDto(account, progress)
        }
    }

    fun create(dto: CreateAccountBudgetDto, userId: UUID): AccountBudgetDto? {
        if (budgetRepo.existsByUserIdAndAccountId(userId, dto.accountId)) return null
        val account = accountRepo.findById(dto.accountId).orElse(null) ?: return null
        if (account.userId != userId) return null
        val periods = settings.periodsFor(userId)
        val current = periods.keyFor(LocalDate.now())
        val budget = budgetRepo.save(
            AccountBudget(
                userId     = userId,
                accountId  = dto.accountId,
                amount     = dto.amount,
                budgetType = dto.budgetType,
                period     = dto.period,
                startDate  = periods.start(current),
            )
        )
        val progress = computeProgress(budget, userId, current.year, current.monthValue, periods)
        return budget.toDto(account, progress)
    }

    fun update(id: UUID, dto: UpdateAccountBudgetDto, userId: UUID): AccountBudgetDto? {
        val existing = budgetRepo.findById(id).orElse(null) ?: return null
        if (existing.userId != userId) return null
        val account = accountRepo.findById(existing.accountId).orElse(null) ?: return null
        val updated = budgetRepo.save(
            AccountBudget(
                id         = existing.id,
                userId     = existing.userId,
                accountId  = existing.accountId,
                amount     = dto.amount,
                budgetType = dto.budgetType,
                period     = dto.period,
                startDate  = existing.startDate,
            )
        )
        val periods = settings.periodsFor(userId)
        val current = periods.keyFor(LocalDate.now())
        val progress = computeProgress(updated, userId, current.year, current.monthValue, periods)
        return updated.toDto(account, progress)
    }

    fun delete(id: UUID, userId: UUID): Boolean {
        val existing = budgetRepo.findById(id).orElse(null) ?: return false
        if (existing.userId != userId) return false
        budgetRepo.deleteById(id)
        return true
    }

    private fun computeProgress(
        budget: AccountBudget, userId: UUID, year: Int, month: Int, periods: PayPeriods,
    ): BigDecimal {
        val (from, to) = when (budget.period) {
            AccountBudgetPeriod.MONTHLY -> {
                val ym = YearMonth.of(year, month)
                periods.start(ym) to periods.end(ym)
            }
            AccountBudgetPeriod.WEEKLY -> {
                val today = LocalDate.now()
                val weekFields = WeekFields.ISO
                val weekStart = today.with(weekFields.dayOfWeek(), 1)
                weekStart to weekStart.plusDays(6)
            }
        }
        val txType = when (budget.budgetType) {
            AccountBudgetType.SPENDING_LIMIT -> TransactionType.EXPENSE
            AccountBudgetType.SAVINGS_TARGET -> TransactionType.INCOME
        }
        return txRepo.sumByAccountForPeriod(userId, budget.accountId, from, to, txType)
    }
}
