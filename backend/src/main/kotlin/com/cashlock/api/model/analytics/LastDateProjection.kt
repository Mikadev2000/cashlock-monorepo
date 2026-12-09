package com.cashlock.api.model.analytics

import java.time.LocalDate
import java.util.UUID

interface LastDateProjection {
    val id: UUID
    val lastDate: LocalDate
}
