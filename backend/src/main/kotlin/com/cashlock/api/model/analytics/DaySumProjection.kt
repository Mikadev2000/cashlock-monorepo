package com.cashlock.api.model.analytics

import java.math.BigDecimal
import java.time.LocalDate

interface DaySumProjection {
    val date: LocalDate
    val total: BigDecimal
}
