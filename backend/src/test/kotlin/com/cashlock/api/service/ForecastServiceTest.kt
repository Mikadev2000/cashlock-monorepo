package com.cashlock.api.service

import com.cashlock.api.model.Forecast
import com.cashlock.api.model.ForecastBill
import com.cashlock.api.model.UpdateForecastBillDto
import com.cashlock.api.model.UpdateForecastDto
import com.cashlock.api.model.analytics.LastDateProjection
import com.cashlock.api.repository.ForecastBillRepository
import com.cashlock.api.repository.ForecastRepository
import com.cashlock.api.repository.TransactionRepository
import io.mockk.every
import io.mockk.mockk
import io.mockk.verify
import org.junit.jupiter.api.Test
import org.springframework.http.HttpStatus
import org.springframework.web.server.ResponseStatusException
import java.math.BigDecimal
import java.time.LocalDate
import java.util.UUID
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith
import kotlin.test.assertNull

class ForecastServiceTest {

    private val userId = UUID.randomUUID()
    private val today = LocalDate.of(2026, 12, 9)

    private val forecastRepo = mockk<ForecastRepository>()
    private val billRepo = mockk<ForecastBillRepository>()
    private val txRepo = mockk<TransactionRepository>()
    private val ownership = mockk<OwnershipGuard>()
    private val service = ForecastService(forecastRepo, billRepo, txRepo, ownership)

    private val forecast = Forecast(userId = userId)

    private fun bill(categoryId: UUID? = null, subcategoryId: UUID? = null, brandId: UUID? = null) = ForecastBill(
        forecastId = forecast.id, name = "Bill", amount = BigDecimal.TEN, position = 0,
        categoryId = categoryId, subcategoryId = subcategoryId, brandId = brandId,
    )

    private fun lastDate(id: UUID, date: LocalDate) = object : LastDateProjection {
        override val id = id
        override val lastDate = date
    }

    private fun billDto(categoryId: UUID? = null, subcategoryId: UUID? = null, brandId: UUID? = null) =
        UpdateForecastBillDto(
            id = UUID.randomUUID(), name = "Bill", amount = BigDecimal.TEN,
            categoryId = categoryId, subcategoryId = subcategoryId, brandId = brandId,
        )

    @Test
    fun `a bill linking to two items is rejected before any row changes`() {
        val dto = UpdateForecastDto(bills = listOf(billDto(categoryId = UUID.randomUUID(), brandId = UUID.randomUUID())))

        val ex = assertFailsWith<ResponseStatusException> { service.save(userId, dto) }

        assertEquals(HttpStatus.BAD_REQUEST, ex.statusCode)
        verify(exactly = 0) { billRepo.deleteByForecastId(any()) }
    }

    @Test
    fun `a foreign link id is rejected before any row changes`() {
        val foreignBrand = UUID.randomUUID()
        every { ownership.visibleBrand(userId, foreignBrand) } throws ResponseStatusException(HttpStatus.NOT_FOUND)
        val dto = UpdateForecastDto(bills = listOf(billDto(brandId = foreignBrand)))

        val ex = assertFailsWith<ResponseStatusException> { service.save(userId, dto) }

        assertEquals(HttpStatus.NOT_FOUND, ex.statusCode)
        verify(exactly = 0) { forecastRepo.save(any()) }
        verify(exactly = 0) { billRepo.deleteByForecastId(any()) }
    }

    @Test
    fun `activity uses the most specific link and skips unlinked bills`() {
        val subId = UUID.randomUUID()
        val brandId = UUID.randomUUID()
        val catId = UUID.randomUUID()
        val bySub = bill(subcategoryId = subId)
        val byBrand = bill(brandId = brandId)
        val byCat = bill(categoryId = catId)
        val custom = bill()
        every { forecastRepo.findByUserId(userId) } returns forecast
        every { billRepo.findByForecastIdOrderByPosition(forecast.id) } returns listOf(bySub, byBrand, byCat, custom)
        every { txRepo.lastExpenseDateBySubcategory(userId, setOf(subId), today) } returns
            listOf(lastDate(subId, LocalDate.of(2026, 11, 12)))
        every { txRepo.lastExpenseDateByBrand(userId, setOf(brandId), today) } returns emptyList()
        every { txRepo.lastExpenseDateByCategory(userId, setOf(catId), today) } returns
            listOf(lastDate(catId, LocalDate.of(2026, 12, 1)))

        val result = service.billActivity(userId, today).associateBy { it.billId }

        assertEquals(3, result.size)
        assertEquals(LocalDate.of(2026, 11, 12), result[bySub.id]?.lastDate)
        assertNull(result[byBrand.id]?.lastDate)
        assertEquals(LocalDate.of(2026, 12, 1), result[byCat.id]?.lastDate)
        assertNull(result[custom.id])
    }

    @Test
    fun `no forecast means no activity and no queries`() {
        every { forecastRepo.findByUserId(userId) } returns null

        assertEquals(emptyList(), service.billActivity(userId, today))
        verify(exactly = 0) { txRepo.lastExpenseDateByCategory(any(), any(), any()) }
    }
}
