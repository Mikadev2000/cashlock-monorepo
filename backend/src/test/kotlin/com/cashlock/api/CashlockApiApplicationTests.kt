package com.cashlock.api

import com.cashlock.api.crypto.generateKeysetJson
import com.cashlock.api.repository.TransactionRepository
import com.cashlock.api.service.SpendingSearchService
import com.cashlock.api.service.UserSettingsService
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

	@Autowired
	private lateinit var txRepo: TransactionRepository

	@Test
	fun billActivityQueriesRun() {
		// Validates the three last-expense-date JPQL queries against the schema; a made-up user has no rows.
		val ids = setOf(UUID.randomUUID())
		val today = LocalDate.now()
		val user = UUID.randomUUID()
		assertEquals(0, txRepo.lastExpenseDateByCategory(user, ids, today).size)
		assertEquals(0, txRepo.lastExpenseDateBySubcategory(user, ids, today).size)
		assertEquals(0, txRepo.lastExpenseDateByBrand(user, ids, today).size)
	}

	@Test
	fun budgetDailySpendQueriesRun() {
		// Validates the per-day budget spend queries (bucketed into pay periods in Kotlin); a made-up user has no rows.
		val user = UUID.randomUUID()
		val today = LocalDate.now()
		assertEquals(0, txRepo.sumByCategoryByDay(user, UUID.randomUUID(), today.minusMonths(2), today).size)
		assertEquals(0, txRepo.sumBySubcategoryByDay(user, UUID.randomUUID(), today.minusMonths(2), today).size)
	}

	@Autowired
	private lateinit var userSettings: UserSettingsService

	@Test
	fun userSettingsDefaultToCalendarMonths() {
		// Reads app.user_settings through the backend role; a user without a row starts months on the 1st.
		assertEquals(1, userSettings.get(UUID.randomUUID()).monthStartDay)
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
