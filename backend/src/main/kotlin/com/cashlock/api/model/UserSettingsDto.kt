package com.cashlock.api.model

import jakarta.validation.constraints.Max
import jakarta.validation.constraints.Min

data class UserSettingsDto(
    val monthStartDay: Int,
)

data class UpdateUserSettingsDto(
    @field:Min(1) @field:Max(31) val monthStartDay: Int,
)

fun UserSettings.toDto() = UserSettingsDto(monthStartDay = monthStartDay)
