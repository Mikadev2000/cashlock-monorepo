package com.cashlock.api.service

import com.cashlock.api.model.Account
import com.cashlock.api.model.AccountDto
import com.cashlock.api.model.AccountType
import com.cashlock.api.model.CreateAccountDto
import com.cashlock.api.model.TransactionType
import com.cashlock.api.model.UpdateAccountDto
import com.cashlock.api.model.toDto
import com.cashlock.api.repository.AccountRepository
import com.cashlock.api.repository.TransactionRepository
import org.springframework.stereotype.Service
import java.math.BigDecimal
import java.time.LocalDate
import java.util.UUID

@Service
class AccountService(
    private val accountRepo: AccountRepository,
    private val txRepo: TransactionRepository,
) {

    fun list(userId: UUID): List<AccountDto> {
        val accounts = accountRepo.findByUserIdAndIsArchivedFalse(userId)
        return accounts.map { it.toDto(computeBalance(it, userId)) }
    }

    fun create(dto: CreateAccountDto, userId: UUID): AccountDto {
        if (dto.isDefault) clearOtherDefaults(userId, null)
        val saved = accountRepo.save(
            Account(
                userId         = userId,
                name           = dto.name,
                type           = dto.type,
                institution    = dto.institution,
                initialBalance = dto.initialBalance,
                currency       = dto.currency,
                isDefault      = dto.isDefault,
            )
        )
        return saved.toDto(saved.initialBalance)
    }

    fun update(id: UUID, dto: UpdateAccountDto, userId: UUID): AccountDto? {
        val existing = accountRepo.findById(id).orElse(null) ?: return null
        if (existing.userId != userId) return null
        if (dto.isDefault) clearOtherDefaults(userId, id)
        val updated = accountRepo.save(
            Account(
                id             = existing.id,
                userId         = existing.userId,
                name           = dto.name,
                type           = dto.type,
                institution    = dto.institution,
                initialBalance = dto.initialBalance,
                currency       = dto.currency,
                isDefault      = dto.isDefault,
                isArchived     = existing.isArchived,
                createdAt      = existing.createdAt,
            )
        )
        return updated.toDto(computeBalance(updated, userId))
    }

    fun archive(id: UUID, userId: UUID): Boolean {
        val existing = accountRepo.findById(id).orElse(null) ?: return false
        if (existing.userId != userId) return false
        accountRepo.save(
            Account(
                id             = existing.id,
                userId         = existing.userId,
                name           = existing.name,
                type           = existing.type,
                institution    = existing.institution,
                initialBalance = existing.initialBalance,
                currency       = existing.currency,
                isDefault      = existing.isDefault,
                isArchived     = true,
                createdAt      = existing.createdAt,
            )
        )
        return true
    }

    fun computeBalance(account: Account, userId: UUID): BigDecimal {
        val income = txRepo.sumByAccountForPeriod(
            userId, account.id, LocalDate.of(1970, 1, 1), LocalDate.now(), TransactionType.INCOME
        )
        val expense = txRepo.sumByAccountForPeriod(
            userId, account.id, LocalDate.of(1970, 1, 1), LocalDate.now(), TransactionType.EXPENSE
        )
        return account.initialBalance + income - expense
    }

    private fun clearOtherDefaults(userId: UUID, excludeId: UUID?) {
        accountRepo.findByUserIdAndIsArchivedFalseAndIsDefaultTrue(userId)
            .filter { it.id != excludeId }
            .forEach { a ->
                accountRepo.save(
                    Account(
                        id             = a.id,
                        userId         = a.userId,
                        name           = a.name,
                        type           = a.type,
                        institution    = a.institution,
                        initialBalance = a.initialBalance,
                        currency       = a.currency,
                        isDefault      = false,
                        isArchived     = a.isArchived,
                        createdAt      = a.createdAt,
                    )
                )
            }
    }

    companion object {
        val SAVINGS_TYPES = setOf(
            AccountType.SAVINGS, AccountType.CASH_ISA, AccountType.STOCKS_ISA,
            AccountType.LISA, AccountType.HTB_ISA, AccountType.PENSION, AccountType.INVESTMENT,
        )
    }
}
