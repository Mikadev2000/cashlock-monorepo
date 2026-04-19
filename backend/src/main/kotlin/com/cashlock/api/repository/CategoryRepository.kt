package com.cashlock.api.repository

import com.cashlock.api.model.Category
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.data.jpa.repository.Query
import org.springframework.data.repository.query.Param
import java.util.UUID

interface CategoryRepository : JpaRepository<Category, UUID> {
    @Query("SELECT c FROM Category c WHERE c.userId = :userId OR (c.isDefault = true AND c.userId IS NULL)")
    fun findByUserIdOrIsDefaultTrue(@Param("userId") userId: UUID): List<Category>

    @Query("SELECT c FROM Category c WHERE (c.userId = :userId OR (c.isDefault = true AND c.userId IS NULL)) AND c.name = :name ORDER BY CASE WHEN c.userId IS NOT NULL THEN 0 ELSE 1 END")
    fun findByUserOrDefaultAndName(@Param("userId") userId: UUID, @Param("name") name: String): List<Category>
}
