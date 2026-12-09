package com.cashlock.api

import com.cashlock.api.crypto.generateKeysetJson
import com.cashlock.api.service.SpendingSearchService
import org.junit.jupiter.api.Test
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.boot.test.context.SpringBootTest
import org.springframework.test.context.DynamicPropertyRegistry
import org.springframework.test.context.DynamicPropertySource
import java.time.LocalDate
import java.util.UUID
import kotlin.test.assertEquals

@SpringBootTest
class CashlockApiApplicationTests {

	@Autowired
	private lateinit var spendingSearch: SpendingSearchService

	@Test
	fun spendingSearchQueryRuns() {
		// Runs the unpaged query against the real database; a made-up user has no rows.
		val today = LocalDate.now()
		val result = spendingSearch.search(UUID.randomUUID(), listOf("coffee"), today.minusDays(30), today)
		assertEquals(0, result.transactionCount)
	}

	@Test
	fun contextLoads() {
		// Verifies that the Spring application context loads without errors
	}

	companion object {
		@JvmStatic
		@DynamicPropertySource
		fun encryption(registry: DynamicPropertyRegistry) {
			// Throwaway key per run: no key material is committed.
			registry.add("cashlock.encryption.keyset") { generateKeysetJson() }
			// Never backfill with a throwaway key; it would make real rows unreadable.
			registry.add("cashlock.encryption.backfill") { "false" }
		}
	}
}
