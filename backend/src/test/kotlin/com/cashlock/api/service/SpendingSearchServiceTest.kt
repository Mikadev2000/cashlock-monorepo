package com.cashlock.api.service

import com.cashlock.api.ai.ZaiToolCall
import com.cashlock.api.model.Brand
import com.cashlock.api.model.Category
import com.cashlock.api.model.Transaction
import com.cashlock.api.model.TransactionType
import com.cashlock.api.repository.BrandRepository
import com.cashlock.api.repository.CategoryRepository
import com.cashlock.api.repository.SubcategoryRepository
import com.cashlock.api.repository.TransactionRepository
import io.mockk.every
import io.mockk.slot
import io.mockk.mockk
import io.mockk.verify
import org.junit.jupiter.api.Test
import org.springframework.data.domain.Pageable
import tools.jackson.databind.json.JsonMapper
import java.math.BigDecimal
import java.time.LocalDate
import java.util.UUID
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertTrue

class SpendingSearchServiceTest {

    private val userId = UUID.randomUUID()
    private val from = LocalDate.of(2026, 11, 1)
    private val to = LocalDate.of(2026, 11, 30)
    private val coffeeCategory = Category(userId = userId, name = "Coffee", icon = null, color = null)
    private val brand = Brand(userId = userId, categoryId = null, name = "Pret", logo = null, color = null)

    private val txRepo = mockk<TransactionRepository>()
    private val categoryRepo = mockk<CategoryRepository> {
        every { findAllById(any()) } returns listOf(coffeeCategory)
    }
    private val subcategoryRepo = mockk<SubcategoryRepository> { every { findAllById(any()) } returns emptyList() }
    private val brandRepo = mockk<BrandRepository> { every { findAllById(any()) } returns listOf(brand) }

    private val service = SpendingSearchService(txRepo, categoryRepo, subcategoryRepo, brandRepo)
    private val mapper = JsonMapper()
    private val tool = SpendingSearchTool(service, mapper)

    private fun tx(amount: String, note: String?, categoryId: UUID? = null, brandId: UUID? = null) = Transaction(
        userId = userId, amount = BigDecimal(amount), categoryId = categoryId, subcategoryId = null,
        cardId = null, toCardId = null, brandId = brandId, locationId = null, date = from, description = note,
        type = TransactionType.EXPENSE, clientUuid = null, syncedAt = null, accountId = null, toAccountId = null,
    )

    private fun stubTransactions(vararg transactions: Transaction) {
        every {
            txRepo.findTopByAmountForPeriod(userId, from, to, TransactionType.EXPENSE, null, any(), null)
        } returns transactions.toList()
    }

    private fun call(arguments: String, name: String = SpendingSearchTool.NAME) =
        mapper.readTree(tool.run(userId, ZaiToolCall("call_1", name, arguments)))

    @Test
    fun `counts a transaction once however many terms it matches`() {
        stubTransactions(tx("4.00", "coffee and a latte"), tx("3.00", "latte"), tx("20.00", "taxi"))

        val result = service.search(userId, listOf("coffee", "latte", "Latte"), from, to)

        assertEquals(BigDecimal("7.00"), result.total)
        assertEquals(2, result.transactionCount)
        assertEquals(
            listOf(TermSpending("coffee", 1, BigDecimal("4.00")), TermSpending("latte", 2, BigDecimal("7.00"))),
            result.byTerm,
        )
    }

    @Test
    fun `matches category and brand names as well as notes`() {
        stubTransactions(
            tx("2.50", null, categoryId = coffeeCategory.id),
            tx("6.00", null, brandId = brand.id),
        )

        assertEquals(BigDecimal("2.50"), service.search(userId, listOf("coffee"), from, to).total)
        assertEquals(BigDecimal("6.00"), service.search(userId, listOf("pret"), from, to).total)
    }

    @Test
    fun `the tool returns numbers and the searched terms, never note text`() {
        stubTransactions(tx("4.00", "latte with Sam at the clinic"))

        val json = tool.run(
            userId,
            ZaiToolCall("call_1", "sum_spending", """{"terms":["latte"],"from":"2026-11-01","to":"2026-11-30"}"""),
        )

        assertEquals(4.0, mapper.readTree(json).get("total").asDouble())
        assertFalse(json.contains("Sam") || json.contains("clinic"))
    }

    @Test
    fun `searches of the same dates in one reply load them once`() {
        stubTransactions(tx("4.00", "latte"), tx("2.00", "tea"))
        val cache = SpendingSearchCache()

        assertEquals(BigDecimal("4.00"), service.search(userId, listOf("latte"), from, to, cache).total)
        assertEquals(BigDecimal("2.00"), service.search(userId, listOf("tea"), from, to, cache).total)

        verify(exactly = 1) { txRepo.findTopByAmountForPeriod(any(), any(), any(), any(), any(), any(), any()) }
    }

    @Test
    fun `a range with too many rows is refused rather than half counted`() {
        val page = slot<Pageable>()
        val rows = List(SpendingSearchService.MAX_ROWS + 1) { tx("1.00", "tea") }
        every {
            txRepo.findTopByAmountForPeriod(userId, from, to, TransactionType.EXPENSE, null, capture(page), null)
        } returns rows

        val json = call("""{"terms":["tea"],"from":"2026-11-01","to":"2026-11-30"}""")

        assertTrue(json.get("error").asString().contains("too many transactions"))
        assertEquals(SpendingSearchService.MAX_ROWS + 1, page.captured.pageSize)
    }

    @Test
    fun `bad arguments come back as an error without touching the database`() {
        val bad = listOf(
            "not json",
            """{"from":"2026-11-01","to":"2026-11-30"}""",
            """{"terms":[],"from":"2026-11-01","to":"2026-11-30"}""",
            """{"terms":[1],"from":"2026-11-01","to":"2026-11-30"}""",
            """{"terms":["a"],"from":"2026-11-01","to":"2026-11-30"}""",
            """{"terms":["tea"],"from":"November","to":"2026-11-30"}""",
            """{"terms":["tea"],"from":"2026-11-30","to":"2026-11-01"}""",
            """{"terms":["tea"],"from":"2020-01-01","to":"2026-11-30"}""",
        )

        bad.forEach { assertTrue(call(it).has("error"), it) }
        assertTrue(call("{}", name = "delete_everything").has("error"))
        verify(exactly = 0) { txRepo.findTopByAmountForPeriod(any(), any(), any(), any(), any(), any(), any()) }
    }
}
