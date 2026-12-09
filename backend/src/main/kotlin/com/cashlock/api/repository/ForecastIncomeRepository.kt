package com.cashlock.api.repository

import com.cashlock.api.model.ForecastIncome
import org.springframework.data.jpa.repository.JpaRepository
import java.util.UUID

interface ForecastIncomeRepository : JpaRepository<ForecastIncome, UUID> {
    fun findByForecastIdOrderByPosition(forecastId: UUID): List<ForecastIncome>
    fun deleteByForecastId(forecastId: UUID)
}
