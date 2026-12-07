package com.cashlock.api

import com.cashlock.api.crypto.generateKeysetJson
import org.junit.jupiter.api.Test
import org.springframework.boot.test.context.SpringBootTest
import org.springframework.test.context.DynamicPropertyRegistry
import org.springframework.test.context.DynamicPropertySource

@SpringBootTest
class CashlockApiApplicationTests {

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
