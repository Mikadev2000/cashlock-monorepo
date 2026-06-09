package com.cashlock.api.repository

import com.cashlock.api.model.AccountBudget
import org.springframework.data.jpa.repository.JpaRepository
import java.util.UUID

interface AccountBudgetRepository : JpaRepository<AccountBudget, UUID> {
    fun findByUserId(userId: UUID): List<AccountBudget>
    fun findByUserIdAndAccountId(userId: UUID, accountId: UUID): AccountBudget?
    fun existsByUserIdAndAccountId(userId: UUID, accountId: UUID): Boolean
}
