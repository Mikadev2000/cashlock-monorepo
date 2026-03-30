package com.cashlock.api.model

import java.math.BigDecimal
import java.util.UUID

interface CategorySumProjection {
    fun getCategoryId(): UUID?
    fun getTotal(): BigDecimal
}
