package com.cashlock.api.repository

import com.cashlock.api.model.Category
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.data.jpa.repository.Query
import org.springframework.data.repository.query.Param
import java.util.UUID

interface CategoryRepository : JpaRepository<Category, UUID> {
    fun findByUserIdOrIsDefaultTrue(userId: UUID): List<Category>

    @Query("SELECT c FROM Category c WHERE (c.userId = :userId OR c.isDefault = true) AND c.name = :name")
    fun findByUserOrDefaultAndName(@Param("userId") userId: UUID, @Param("name") name: String): Category?
}
