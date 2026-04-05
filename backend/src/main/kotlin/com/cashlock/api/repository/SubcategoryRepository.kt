package com.cashlock.api.repository

import com.cashlock.api.model.Subcategory
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.data.jpa.repository.Query
import org.springframework.data.repository.query.Param
import java.util.UUID

interface SubcategoryRepository : JpaRepository<Subcategory, UUID> {
    fun findByCategoryIdAndIsArchivedFalse(categoryId: UUID): List<Subcategory>

    @Query("SELECT s FROM Subcategory s WHERE s.categoryId = :categoryId AND s.isArchived = false AND s.name = :name")
    fun findByCategoryIdAndIsArchivedFalseAndName(@Param("categoryId") categoryId: UUID, @Param("name") name: String): Subcategory?
}
