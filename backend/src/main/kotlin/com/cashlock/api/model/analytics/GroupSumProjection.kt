package com.cashlock.api.model.analytics

import java.math.BigDecimal
import java.util.UUID

interface GroupSumProjection {
    val id: UUID?
    val total: BigDecimal
}
