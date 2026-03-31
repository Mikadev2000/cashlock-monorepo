package com.cashlock.api.repository

import com.cashlock.api.model.Subcategory
import org.springframework.data.jpa.repository.JpaRepository
import java.util.UUID

interface SubcategoryRepository : JpaRepository<Subcategory, UUID> {
    fun findByCategoryIdAndIsArchivedFalse(categoryId: UUID): List<Subcategory>
}
