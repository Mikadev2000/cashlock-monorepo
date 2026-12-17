package com.cashlock.api.service

import org.junit.jupiter.api.Test
import org.junit.jupiter.api.assertThrows
import java.time.LocalDate
import java.time.YearMonth
import kotlin.test.assertEquals

class PayPeriodsTest {

    private fun d(y: Int, m: Int, day: Int) = LocalDate.of(y, m, day)

    @Test
    fun `start day 1 is the calendar month`() {
        val p = PayPeriods.CALENDAR
        val nov = YearMonth.of(2026, 11)
        assertEquals(d(2026, 11, 1), p.start(nov))
        assertEquals(d(2026, 11, 30), p.end(nov))
        assertEquals(nov, p.keyFor(d(2026, 11, 1)))
        assertEquals(nov, p.keyFor(d(2026, 11, 30)))
        assertEquals(d(2026, 1, 1), p.yearStart(2026))
    }

    @Test
    fun `a period is keyed by the month it starts in`() {
        val p = PayPeriods(15)
        val nov = YearMonth.of(2026, 11)
        assertEquals(d(2026, 11, 15), p.start(nov))
        assertEquals(d(2026, 12, 14), p.end(nov))
        assertEquals(YearMonth.of(2026, 10), p.keyFor(d(2026, 11, 14)))
        assertEquals(nov, p.keyFor(d(2026, 11, 15)))
        assertEquals(nov, p.keyFor(d(2026, 12, 14)))
        assertEquals(YearMonth.of(2026, 12), p.keyFor(d(2026, 12, 15)))
    }

    @Test
    fun `the December period runs into the next year`() {
        val p = PayPeriods(15)
        val dec = YearMonth.of(2026, 12)
        assertEquals(d(2027, 1, 14), p.end(dec))
        assertEquals(dec, p.keyFor(d(2027, 1, 3)))
        assertEquals(d(2027, 1, 15), p.yearStart(2027))
    }

    @Test
    fun `days past the end of a short month fall on its last day`() {
        val p = PayPeriods(31)
        assertEquals(d(2027, 2, 28), p.start(YearMonth.of(2027, 2)))
        assertEquals(d(2028, 2, 29), p.start(YearMonth.of(2028, 2)))
        assertEquals(d(2027, 2, 27), p.end(YearMonth.of(2027, 1)))
        assertEquals(d(2027, 3, 30), p.end(YearMonth.of(2027, 2)))
        assertEquals(YearMonth.of(2027, 1), p.keyFor(d(2027, 2, 27)))
        assertEquals(YearMonth.of(2027, 2), p.keyFor(d(2027, 2, 28)))
        assertEquals(YearMonth.of(2027, 4), p.keyFor(d(2027, 4, 30)))
    }

    @Test
    fun `rejects start days outside 1 to 31`() {
        assertThrows<IllegalArgumentException> { PayPeriods(0) }
        assertThrows<IllegalArgumentException> { PayPeriods(32) }
    }
}
