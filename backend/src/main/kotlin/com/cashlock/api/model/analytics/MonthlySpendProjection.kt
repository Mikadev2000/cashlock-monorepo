package com.cashlock.api.model.analytics

import java.math.BigDecimal

interface MonthlySpendProjection {
    val year: Int
    val month: Int
    val total: BigDecimal
}
