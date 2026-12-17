package com.cashlock.api.service

import com.cashlock.api.model.TransactionType
import com.cashlock.api.model.analytics.DaySumDto
import com.cashlock.api.model.analytics.GroupSumDto
import com.cashlock.api.model.analytics.TotalsDto
import io.mockk.every
import io.mockk.mockk
import io.mockk.verify
import org.junit.jupiter.api.Test
import tools.jackson.databind.json.JsonMapper
import java.math.BigDecimal
import java.time.LocalDate
import java.util.UUID
import kotlin.test.assertEquals
import kotlin.test.assertFalse

class AiContextBuilderTest {

    private val userId = UUID.randomUUID()
    private val analytics = mockk<AnalyticsService>()
    private val settings = mockk<UserSettingsService> {
        every { periodsFor(any()) } returns PayPeriods.CALENDAR
    }
    private val mapper = JsonMapper()
    private val builder = AiContextBuilder(analytics, settings, mapper)

    // Wednesday 9 December 2026: the week started on Monday the 7th.
    private val today = LocalDate.of(2026, 12, 9)

    private fun stubAnalytics() {
        every { analytics.totals(userId, any(), any(), TransactionType.EXPENSE, null) } returns TotalsDto(BigDecimal("100.00"))
        every { analytics.totals(userId, any(), any(), TransactionType.INCOME, null) } returns TotalsDto(BigDecimal("250.00"))
        every { analytics.spendingByDay(userId, any(), any(), TransactionType.EXPENSE, null) } returns
            listOf(DaySumDto(LocalDate.of(2026, 12, 8), BigDecimal("12.50")))
        every {
            analytics.groupSums(userId, any(), any(), TransactionType.EXPENSE, null, GroupBy.CATEGORY, null)
        } returns listOf(
            GroupSumDto(UUID.randomUUID(), "Groceries", BigDecimal("60.00")),
            GroupSumDto(null, null, BigDecimal("40.00")),
        )
        every {
            analytics.groupSums(userId, any(), any(), TransactionType.EXPENSE, null, GroupBy.BRAND, AiContextBuilder.TOP_BRANDS)
        } returns listOf(GroupSumDto(UUID.randomUUID(), "Tesco", BigDecimal("35.00")))
    }

    @Test
    fun `weeks start on Monday and months run up to today`() {
        stubAnalytics()

        val summary = mapper.readTree(builder.build(userId, today))

        assertEquals("2026-12-09", summary.get("today").asString())
        assertEquals("Wednesday", summary.get("todayDayOfWeek").asString())
        assertEquals("2026-12-07", summary.get("thisWeek").get("from").asString())
        assertEquals("2026-12-09", summary.get("thisWeek").get("to").asString())
        assertEquals("2026-11-30", summary.get("lastWeek").get("from").asString())
        assertEquals("2026-12-06", summary.get("lastWeek").get("to").asString())
        assertEquals("2026-12-01", summary.get("thisMonth").get("from").asString())
        assertEquals("2026-12-09", summary.get("thisMonth").get("to").asString())
        assertEquals("2026-11-30", summary.get("lastMonth").get("to").asString())

        val trend = summary.get("monthlyTrend")
        assertEquals(AiContextBuilder.TREND_MONTHS.toInt(), trend.size())
        assertEquals("2026-07", trend.get(0).get("month").asString())
        assertEquals("2026-12", trend.get(trend.size() - 1).get("month").asString())

        verify { analytics.totals(userId, LocalDate.of(2026, 12, 1), today, TransactionType.EXPENSE, null) }
    }

    @Test
    fun `months follow the user's month start day`() {
        stubAnalytics()
        every { settings.periodsFor(userId) } returns PayPeriods(15)

        // 9 Dec falls in the period that started on 15 Nov.
        val summary = mapper.readTree(builder.build(userId, today))

        assertEquals(15, summary.get("monthStartDay").asInt())
        assertEquals("2026-11", summary.get("thisMonth").get("month").asString())
        assertEquals("2026-11-15", summary.get("thisMonth").get("from").asString())
        assertEquals("2026-12-09", summary.get("thisMonth").get("to").asString())
        assertEquals("2026-10-15", summary.get("lastMonth").get("from").asString())
        assertEquals("2026-11-14", summary.get("lastMonth").get("to").asString())

        val trend = summary.get("monthlyTrend")
        assertEquals("2026-06", trend.get(0).get("month").asString())
        assertEquals("2026-06-15", trend.get(0).get("from").asString())
        assertEquals("2026-07-14", trend.get(0).get("to").asString())
    }

    @Test
    fun `names unnamed groups and includes only aggregate fields`() {
        stubAnalytics()

        val json = builder.build(userId, today)
        val month = mapper.readTree(json).get("thisMonth")

        assertEquals(60.0, month.get("expenseByCategory").get("Groceries").asDouble())
        assertEquals(40.0, month.get("expenseByCategory").get("Uncategorised").asDouble())
        assertEquals(35.0, month.get("topBrandsByExpense").get("Tesco").asDouble())

        // No ids, descriptions or locations leave the backend.
        listOf("\"id\"", "description", "location", "card", "account").forEach {
            assertFalse(json.contains(it, ignoreCase = true), "summary must not contain $it")
        }
    }
}
