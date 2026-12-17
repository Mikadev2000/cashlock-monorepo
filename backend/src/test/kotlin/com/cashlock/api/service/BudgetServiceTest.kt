package com.cashlock.api.service

import com.cashlock.api.model.Budget
import com.cashlock.api.model.Category
import com.cashlock.api.model.analytics.DaySumProjection
import com.cashlock.api.repository.BudgetRepository
import com.cashlock.api.repository.CategoryRepository
import com.cashlock.api.repository.SubcategoryRepository
import com.cashlock.api.repository.TransactionRepository
import io.mockk.every
import io.mockk.mockk
import io.mockk.verify
import org.junit.jupiter.api.Test
import java.math.BigDecimal
import java.time.LocalDate
import java.util.Optional
import java.util.UUID
import kotlin.test.assertEquals

class BudgetServiceTest {

    private val userId = UUID.randomUUID()
    private val category = Category(userId = userId, name = "Groceries", icon = null, color = null)

    private val budgetRepo = mockk<BudgetRepository>()
    private val categoryRepo = mockk<CategoryRepository>()
    private val subcategoryRepo = mockk<SubcategoryRepository>()
    private val txRepo = mockk<TransactionRepository>()
    private val ownership = mockk<OwnershipGuard>()
    private val settings = mockk<UserSettingsService>()
    private val service = BudgetService(budgetRepo, categoryRepo, subcategoryRepo, txRepo, ownership, settings)

    // Created on 1 Nov, before the user chose a pay day: its first period is still keyed November.
    private val budget = Budget(
        userId = userId, categoryId = category.id, subcategoryId = null,
        amount = BigDecimal("100.00"), rollover = true, rolloverCap = null,
        startDate = LocalDate.of(2026, 11, 1),
    )

    private fun day(date: LocalDate, total: String) = object : DaySumProjection {
        override val date = date
        override val total = BigDecimal(total)
    }

    private fun stub(startDay: Int, days: List<DaySumProjection>) {
        every { settings.periodsFor(userId) } returns PayPeriods(startDay)
        every { budgetRepo.findByUserIdAndCategoryId(userId, category.id) } returns budget
        every { categoryRepo.findById(category.id) } returns Optional.of(category)
        every { txRepo.sumByCategoryByDay(userId, category.id, any(), any()) } returns days
    }

    @Test
    fun `spend is bucketed by pay-cycle period and rolls over`() {
        stub(15, listOf(
            day(LocalDate.of(2026, 11, 20), "10.00"),
            day(LocalDate.of(2026, 12, 14), "20.00"), // last day of the November period
            day(LocalDate.of(2026, 12, 15), "25.00"), // first day of the December period
        ))

        val dto = service.statusForTarget(userId, category.id, null, 2026, 12)!!

        // November period (15 Nov – 14 Dec): 100 - 30 = 70 carried into December.
        assertEquals(BigDecimal("70.00"), dto.rolloverBalance)
        assertEquals(BigDecimal("170.00"), dto.effectiveAmount)
        assertEquals(BigDecimal("25.00"), dto.spent)
        verify { txRepo.sumByCategoryByDay(userId, category.id, LocalDate.of(2026, 11, 15), LocalDate.of(2027, 1, 14)) }
    }

    @Test
    fun `start day 1 keeps calendar months`() {
        stub(1, listOf(
            day(LocalDate.of(2026, 11, 30), "40.00"),
            day(LocalDate.of(2026, 12, 1), "15.00"),
        ))

        val dto = service.statusForTarget(userId, category.id, null, 2026, 12)!!

        assertEquals(BigDecimal("60.00"), dto.rolloverBalance)
        assertEquals(BigDecimal("15.00"), dto.spent)
        verify { txRepo.sumByCategoryByDay(userId, category.id, LocalDate.of(2026, 11, 1), LocalDate.of(2026, 12, 31)) }
    }
}
