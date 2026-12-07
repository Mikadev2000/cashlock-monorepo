package com.cashlock.api.repository

import com.cashlock.api.model.Subcategory
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.data.jpa.repository.Query
import org.springframework.data.repository.query.Param
import java.util.UUID

interface SubcategoryRepository : JpaRepository<Subcategory, UUID> {
    // Shared default categories can hold subcategories from many users, so every
    // lookup is restricted to the caller's own rows plus shared defaults.
    @Query("SELECT s FROM Subcategory s WHERE s.categoryId = :categoryId AND s.isArchived = false AND (s.userId IS NULL OR s.userId = :userId)")
    fun findVisibleByCategoryId(@Param("categoryId") categoryId: UUID, @Param("userId") userId: UUID): List<Subcategory>

    @Query("SELECT s FROM Subcategory s WHERE s.categoryId = :categoryId AND s.isArchived = false AND s.name = :name AND (s.userId IS NULL OR s.userId = :userId)")
    fun findVisibleByCategoryIdAndName(@Param("categoryId") categoryId: UUID, @Param("name") name: String, @Param("userId") userId: UUID): Subcategory?
}
