import { addDays, format, parseISO } from 'date-fns'
import {
  periodDayIndex, periodKeyFor, periodLength, periodStart, shiftPeriod, type PeriodKey,
} from '@/lib/periods'
import type { ForecastData } from '@/api/forecast'
import type { DaySum } from '@/api/analytics'

export function parseAmount(value: string): number {
  return Number.parseFloat(value) || 0
}

export function computeForecast(data: ForecastData) {
  const extraIncome = data.incomes.reduce((sum, i) => sum + (i.amount || 0), 0)
  const totalIncome = data.baseIncome + data.additionalIncome + extraIncome
  const totalBills = data.bills.reduce((sum, b) => sum + (b.amount || 0), 0)
  const freeMoney = totalIncome - totalBills
  return {
    totalIncome,
    /** Everything above base income: the additional figure plus extra streams. */
    additionalTotal: data.additionalIncome + extraIncome,
    totalBills,
    freeMoney,
    isNegative: freeMoney < 0,
    perWeek: freeMoney / 4.33,
    perDay: freeMoney / 30,
  }
}

/** Share of income taken by [part], as a 0-100 percentage; 0 when there is no income. */
export function percentOf(part: number, income: number): number {
  if (income <= 0) return 0
  return Math.min(100, Math.max(0, (part / income) * 100))
}

export interface BillActivityText {
  /** True when a matching transaction exists in the current month (pay period). */
  addedThisMonth: boolean
  text: string
}

const monthIndex = (k: PeriodKey) => k.year * 12 + k.month

/**
 * "Added 12 Nov · 1 month ago" for the newest matching transaction of a linked bill.
 * Months follow the user's month start day (1 = calendar months).
 */
export function describeBillActivity(
  lastDate: string | null | undefined,
  today: Date,
  startDay = 1,
): BillActivityText {
  if (!lastDate) return { addedThisMonth: false, text: 'No matching transaction yet' }
  const date = parseISO(lastDate)
  const months = monthIndex(periodKeyFor(today, startDay)) - monthIndex(periodKeyFor(date, startDay))
  let ago = ''
  if (months === 1) ago = ' · 1 month ago'
  else if (months > 1) ago = ` · ${months} months ago`
  return { addedThisMonth: months <= 0, text: `Added ${format(date, 'd MMM')}${ago}` }
}

export interface CashFlowPoint {
  /**
   * Category-axis key: the day of the month ("12") for calendar months, otherwise the date
   * ("15 Dec"), since a pay period can contain the same day number twice.
   */
  label: string
  /** The date this point is for, e.g. "12 Dec". */
  dateLabel: string
  /** Free money spread evenly over the month, cumulative. */
  allowance: number
  /** Spending so far this month, cumulative; null for days that haven't happened. */
  actual: number | null
  /** Average cumulative spending at this day over the previous months. */
  average: number | null
}

function cumulativeByDay(key: PeriodKey, startDay: number, byDate: Map<string, number>): number[] {
  const start = periodStart(key, startDay)
  const out: number[] = []
  let running = 0
  for (let i = 0; i < periodLength(key, startDay); i++) {
    running += byDate.get(format(addDays(start, i), 'yyyy-MM-dd')) ?? 0
    out.push(running)
  }
  return out
}

/**
 * Day-by-day cumulative series for the current month (pay period): the forecast allowance,
 * spending so far, and the average pace over the previous [monthsBack] full months.
 */
export function buildCashFlowSeries(
  freeMoney: number,
  today: Date,
  daySums: DaySum[],
  monthsBack = 3,
  startDay = 1,
): CashFlowPoint[] {
  const byDate = new Map(daySums.map(d => [d.date, d.total]))
  const thisPeriod = periodKeyFor(today, startDay)
  const start = periodStart(thisPeriod, startDay)
  const days = periodLength(thisPeriod, startDay)
  const todayDay = periodDayIndex(today, thisPeriod, startDay)
  const current = cumulativeByDay(thisPeriod, startDay, byDate)
  const previous = Array.from({ length: monthsBack }, (_, i) =>
    cumulativeByDay(shiftPeriod(thisPeriod, -(i + 1)), startDay, byDate),
  )
  const budget = Math.max(freeMoney, 0)

  return Array.from({ length: days }, (_, i) => {
    const day = i + 1
    const date = addDays(start, i)
    const avg = previous.reduce((sum, m) => sum + m[Math.min(day, m.length) - 1], 0) / (monthsBack || 1)
    return {
      label: startDay === 1 ? String(day) : format(date, 'd MMM'),
      dateLabel: format(date, 'd MMM'),
      allowance: (budget * day) / days,
      actual: day <= todayDay ? current[i] : null,
      average: monthsBack > 0 ? avg : null,
    }
  })
}
