package com.cashlock.api.repository

import com.cashlock.api.model.Forecast
import org.springframework.data.jpa.repository.JpaRepository
import java.util.UUID

interface ForecastRepository : JpaRepository<Forecast, UUID> {
    fun findByUserId(userId: UUID): Forecast?
}
