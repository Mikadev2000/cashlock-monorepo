package com.cashlock.api.repository

import com.cashlock.api.model.ForecastBill
import org.springframework.data.jpa.repository.JpaRepository
import java.util.UUID

interface ForecastBillRepository : JpaRepository<ForecastBill, UUID> {
    fun findByForecastIdOrderByPosition(forecastId: UUID): List<ForecastBill>
    fun deleteByForecastId(forecastId: UUID)
}
