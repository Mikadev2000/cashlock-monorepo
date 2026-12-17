package com.cashlock.api.model

import jakarta.validation.Validation
import org.junit.jupiter.api.Test
import kotlin.test.assertEquals
import kotlin.test.assertTrue

class UpdateUserSettingsDtoTest {

    private val validator = Validation.buildDefaultValidatorFactory().validator

    @Test
    fun `accepts month start days 1 to 31`() {
        listOf(1, 15, 31).forEach {
            assertTrue(validator.validate(UpdateUserSettingsDto(monthStartDay = it)).isEmpty(), "day $it")
        }
    }

    @Test
    fun `rejects month start days outside 1 to 31`() {
        listOf(0, 32, -1).forEach {
            assertEquals(1, validator.validate(UpdateUserSettingsDto(monthStartDay = it)).size, "day $it")
        }
    }
}
