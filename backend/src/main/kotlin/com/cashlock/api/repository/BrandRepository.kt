package com.cashlock.api.repository

import com.cashlock.api.model.Brand
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.data.jpa.repository.Query
import org.springframework.data.repository.query.Param
import java.util.UUID

interface BrandRepository : JpaRepository<Brand, UUID> {
    @Query("SELECT b FROM Brand b WHERE b.userId = :userId OR (b.isDefault = true AND b.userId IS NULL)")
    fun findByUserIdOrIsDefaultTrue(@Param("userId") userId: UUID): List<Brand>

    @Query("SELECT b FROM Brand b WHERE (b.userId = :userId OR (b.isDefault = true AND b.userId IS NULL)) AND b.name = :name ORDER BY CASE WHEN b.userId IS NOT NULL THEN 0 ELSE 1 END")
    fun findByUserOrDefaultAndName(@Param("userId") userId: UUID, @Param("name") name: String): List<Brand>
}
