package com.cashlock.api.repository

import com.cashlock.api.model.Account
import org.springframework.data.jpa.repository.JpaRepository
import java.util.UUID

interface AccountRepository : JpaRepository<Account, UUID> {
    fun findByUserIdAndIsArchivedFalse(userId: UUID): List<Account>
    fun findByUserIdAndIsArchivedFalseAndIsDefaultTrue(userId: UUID): List<Account>
}
