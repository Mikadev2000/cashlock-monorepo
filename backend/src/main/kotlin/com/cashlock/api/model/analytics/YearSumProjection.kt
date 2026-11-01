package com.cashlock.api.model.analytics

import java.math.BigDecimal

interface YearSumProjection {
    val year: Int
    val total: BigDecimal
}
