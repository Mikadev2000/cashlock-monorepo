package com.cashlock.api.repository

import com.cashlock.api.model.Card
import org.springframework.data.jpa.repository.JpaRepository
import java.util.UUID

interface CardRepository : JpaRepository<Card, UUID> {
    fun findByUserIdAndIsArchivedFalse(userId: UUID): List<Card>
}
