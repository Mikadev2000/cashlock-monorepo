package com.cashlock.api.repository

import com.cashlock.api.model.Location
import org.springframework.data.jpa.repository.JpaRepository
import java.util.UUID

interface LocationRepository : JpaRepository<Location, UUID> {
    fun findByUserId(userId: UUID): List<Location>
    fun findByUserIdAndName(userId: UUID, name: String): Location?
}
