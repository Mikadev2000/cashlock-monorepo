package com.cashlock.api.repository

import com.cashlock.api.model.Category
import org.springframework.data.jpa.repository.JpaRepository
import java.util.UUID

interface CategoryRepository : JpaRepository<Category, UUID> {
    fun findByUserIdOrIsDefaultTrue(userId: UUID): List<Category>
}
