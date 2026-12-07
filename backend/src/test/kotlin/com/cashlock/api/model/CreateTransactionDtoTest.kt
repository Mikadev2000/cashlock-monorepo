package com.cashlock.api.model

import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Test
import tools.jackson.module.kotlin.jacksonObjectMapper
import tools.jackson.module.kotlin.readValue
import java.util.UUID

class CreateTransactionDtoTest {

    private val mapper = jacksonObjectMapper()

    @Test
    fun `reads the idempotency key under either name`() {
        val key = UUID.randomUUID()

        for (name in listOf("clientUuid", "client_uuid")) {
            val dto = mapper.readValue<CreateTransactionDto>(
                """{"amount": 5, "date": "2026-12-07", "$name": "$key"}"""
            )
            assertEquals(key, dto.clientUuid, name)
        }
    }
}
