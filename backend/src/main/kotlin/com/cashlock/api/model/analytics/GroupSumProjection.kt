package com.cashlock.api.model.analytics

import java.math.BigDecimal
import java.util.UUID

interface GroupSumProjection {
    fun getId(): UUID?
    fun getTotal(): BigDecimal
}
