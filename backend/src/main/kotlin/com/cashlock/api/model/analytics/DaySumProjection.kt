package com.cashlock.api.model.analytics

import java.math.BigDecimal
import java.time.LocalDate

interface DaySumProjection {
    fun getDate(): LocalDate
    fun getTotal(): BigDecimal
}
