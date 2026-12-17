import { addDays, addMonths, differenceInCalendarDays, format, getDaysInMonth } from 'date-fns'

/**
 * Budgeting periods that start on a chosen day of the month (the user's payday).
 *
 * A period is keyed by the month it starts in: with startDay 15, `{ year: 2026, month: 11 }`
 * covers 15 Nov – 14 Dec. A start day past the end of a shorter month falls on its last day.
 * With startDay 1 every period is exactly a calendar month.
 *
 * Mirrors the backend's `PayPeriods.kt`; keep the two in step.
 */
export interface PeriodKey {
  year: number
  month: number // 1-indexed
}

const ISO = 'yyyy-MM-dd'

export function shiftPeriod(key: PeriodKey, months: number): PeriodKey {
  const d = addMonths(new Date(key.year, key.month - 1, 1), months)
  return { year: d.getFullYear(), month: d.getMonth() + 1 }
}

export function periodStart(key: PeriodKey, startDay: number): Date {
  const first = new Date(key.year, key.month - 1, 1)
  return new Date(key.year, key.month - 1, Math.min(startDay, getDaysInMonth(first)))
}

export function periodEnd(key: PeriodKey, startDay: number): Date {
  return addDays(periodStart(shiftPeriod(key, 1), startDay), -1)
}

/** The period's first and last day as "YYYY-MM-DD". */
export function periodRange(key: PeriodKey, startDay: number): { from: string; to: string } {
  return {
    from: format(periodStart(key, startDay), ISO),
    to: format(periodEnd(key, startDay), ISO),
  }
}

/** The key of the period that contains `date`. */
export function periodKeyFor(date: Date, startDay: number): PeriodKey {
  const key = { year: date.getFullYear(), month: date.getMonth() + 1 }
  return differenceInCalendarDays(date, periodStart(key, startDay)) < 0 ? shiftPeriod(key, -1) : key
}

export function isSamePeriod(a: PeriodKey, b: PeriodKey): boolean {
  return a.year === b.year && a.month === b.month
}

/** Number of days in the period. */
export function periodLength(key: PeriodKey, startDay: number): number {
  return differenceInCalendarDays(periodEnd(key, startDay), periodStart(key, startDay)) + 1
}

/** 1-based position of `date` within the period. */
export function periodDayIndex(date: Date, key: PeriodKey, startDay: number): number {
  return differenceInCalendarDays(date, periodStart(key, startDay)) + 1
}

/** First day of the year's first (January) period. */
export function yearStart(year: number, startDay: number): Date {
  return periodStart({ year, month: 1 }, startDay)
}

/** "November 2026" for calendar months, otherwise the real dates, e.g. "15 Nov – 14 Dec 2026". */
export function formatPeriodLabel(key: PeriodKey, startDay: number): string {
  const start = periodStart(key, startDay)
  if (startDay === 1) return format(start, 'MMMM yyyy')
  const end = periodEnd(key, startDay)
  const startFmt = start.getFullYear() === end.getFullYear() ? 'd MMM' : 'd MMM yyyy'
  return `${format(start, startFmt)} – ${format(end, 'd MMM yyyy')}`
}

/** Short axis label: "Nov" for calendar months, otherwise the start date, e.g. "15 Nov". */
export function formatPeriodShort(key: PeriodKey, startDay: number): string {
  return format(periodStart(key, startDay), startDay === 1 ? 'MMM' : 'd MMM')
}
