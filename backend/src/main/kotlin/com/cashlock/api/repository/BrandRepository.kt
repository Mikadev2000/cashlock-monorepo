package com.cashlock.api.repository

import com.cashlock.api.model.Brand
import org.springframework.data.jpa.repository.JpaRepository
import java.util.UUID

interface BrandRepository : JpaRepository<Brand, UUID> {
    fun findByUserIdOrIsDefaultTrue(userId: UUID): List<Brand>
}
