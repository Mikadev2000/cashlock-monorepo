package com.cashlock.api.service

import com.cashlock.api.model.Account
import com.cashlock.api.model.AccountType
import com.cashlock.api.model.Category
import com.cashlock.api.model.CreateTransactionDto
import com.cashlock.api.repository.AccountRepository
import com.cashlock.api.repository.BrandRepository
import com.cashlock.api.repository.CardRepository
import com.cashlock.api.repository.CategoryRepository
import com.cashlock.api.repository.LocationRepository
import com.cashlock.api.repository.SubcategoryRepository
import com.cashlock.api.repository.TransactionRepository
import io.mockk.every
import io.mockk.mockk
import io.mockk.verify
import org.junit.jupiter.api.Test
import org.springframework.http.HttpStatus
import org.springframework.web.server.ResponseStatusException
import java.math.BigDecimal
import java.time.LocalDate
import java.util.Optional
import java.util.UUID
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith

class OwnershipGuardTest {

    private val alice = UUID.randomUUID()
    private val bob = UUID.randomUUID()

    private val accountRepo = mockk<AccountRepository>()
    private val categoryRepo = mockk<CategoryRepository>()
    private val subcategoryRepo = mockk<SubcategoryRepository>()
    private val brandRepo = mockk<BrandRepository>()
    private val guard = OwnershipGuard(accountRepo, categoryRepo, subcategoryRepo, brandRepo)

    private val bobsAccount = Account(userId = bob, name = "Bob's savings", type = AccountType.SAVINGS, institution = null)

    @Test
    fun `own account is returned`() {
        val alicesAccount = Account(userId = alice, name = "Current", type = AccountType.CURRENT, institution = null)
        every { accountRepo.findById(alicesAccount.id) } returns Optional.of(alicesAccount)

        assertEquals(alicesAccount, guard.ownedAccount(alice, alicesAccount.id))
    }

    @Test
    fun `another user's account looks the same as a missing one`() {
        every { accountRepo.findById(any()) } returns Optional.empty()
        every { accountRepo.findById(bobsAccount.id) } returns Optional.of(bobsAccount)

        val foreign = assertFailsWith<ResponseStatusException> { guard.ownedAccount(alice, bobsAccount.id) }
        val missing = assertFailsWith<ResponseStatusException> { guard.ownedAccount(alice, UUID.randomUUID()) }

        assertEquals(HttpStatus.NOT_FOUND, foreign.statusCode)
        assertEquals(missing.statusCode, foreign.statusCode)
        assertEquals(missing.reason, foreign.reason)
    }

    @Test
    fun `shared default categories are visible, other users' are not`() {
        val shared = Category(userId = null, name = "Food", icon = null, color = null, isDefault = true)
        val bobs = Category(userId = bob, name = "Bob's hobby", icon = null, color = null)
        every { categoryRepo.findById(shared.id) } returns Optional.of(shared)
        every { categoryRepo.findById(bobs.id) } returns Optional.of(bobs)

        assertEquals(shared, guard.visibleCategory(alice, shared.id))
        assertFailsWith<ResponseStatusException> { guard.visibleCategory(alice, bobs.id) }
    }

    @Test
    fun `a transaction cannot be linked to another user's account`() {
        every { accountRepo.findById(bobsAccount.id) } returns Optional.of(bobsAccount)
        val txRepo = mockk<TransactionRepository>(relaxed = true)
        val service = TransactionService(
            repo = txRepo,
            categoryRepo = categoryRepo,
            subcategoryRepo = subcategoryRepo,
            cardRepo = mockk<CardRepository>(),
            brandRepo = mockk<BrandRepository>(),
            locationRepo = mockk<LocationRepository>(),
            ownership = guard,
            eventPublisher = mockk(relaxed = true),
        )
        val dto = CreateTransactionDto(
            amount = BigDecimal("12.50"), categoryName = null, subcategoryName = null, cardName = null,
            toCardName = null, brandName = null, locationName = null, date = LocalDate.now(),
            description = null, type = null, clientUuid = null, accountId = bobsAccount.id,
        )

        val error = assertFailsWith<ResponseStatusException> { service.create(dto, alice) }

        assertEquals(HttpStatus.NOT_FOUND, error.statusCode)
        verify(exactly = 0) { txRepo.save(any()) }
    }
}
