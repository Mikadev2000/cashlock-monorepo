package com.cashlock.api.repository

import com.cashlock.api.model.Card
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.data.jpa.repository.Query
import org.springframework.data.repository.query.Param
import java.util.UUID

interface CardRepository : JpaRepository<Card, UUID> {
    fun findByUserIdAndIsArchivedFalse(userId: UUID): List<Card>

    @Query("SELECT c FROM Card c WHERE c.userId = :userId AND c.isArchived = false AND c.name = :name")
    fun findByUserIdAndIsArchivedFalseAndName(@Param("userId") userId: UUID, @Param("name") name: String): Card?

    fun findByUserIdAndIsArchivedFalseAndIsDefaultTrue(userId: UUID): List<Card>
}
