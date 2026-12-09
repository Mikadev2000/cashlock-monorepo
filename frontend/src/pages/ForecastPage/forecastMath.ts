import { differenceInCalendarMonths, format, getDate, getDaysInMonth, parseISO, startOfMonth, subMonths } from 'date-fns'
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
  /** True when a matching transaction exists in the current calendar month. */
  addedThisMonth: boolean
  text: string
}

/** "Added 12 Nov · 1 month ago" for the newest matching transaction of a linked bill. */
export function describeBillActivity(lastDate: string | null | undefined, today: Date): BillActivityText {
  if (!lastDate) return { addedThisMonth: false, text: 'No matching transaction yet' }
  const date = parseISO(lastDate)
  const months = differenceInCalendarMonths(today, date)
  let ago = ''
  if (months === 1) ago = ' · 1 month ago'
  else if (months > 1) ago = ` · ${months} months ago`
  return { addedThisMonth: months <= 0, text: `Added ${format(date, 'd MMM')}${ago}` }
}

export interface CashFlowPoint {
  /** Day of the month as a string, used as the category-axis key. */
  label: string
  /** Free money spread evenly over the month, cumulative. */
  allowance: number
  /** Spending so far this month, cumulative; null for days that haven't happened. */
  actual: number | null
  /** Average cumulative spending at this day over the previous months. */
  average: number | null
}

function cumulativeByDay(monthStart: Date, byDate: Map<string, number>): number[] {
  const days = getDaysInMonth(monthStart)
  const out: number[] = []
  let running = 0
  for (let d = 1; d <= days; d++) {
    const key = format(new Date(monthStart.getFullYear(), monthStart.getMonth(), d), 'yyyy-MM-dd')
    running += byDate.get(key) ?? 0
    out.push(running)
  }
  return out
}

/**
 * Day-by-day cumulative series for the current month: the forecast allowance, spending so far,
 * and the average pace over the previous [monthsBack] full months.
 */
export function buildCashFlowSeries(
  freeMoney: number,
  today: Date,
  daySums: DaySum[],
  monthsBack = 3,
): CashFlowPoint[] {
  const byDate = new Map(daySums.map(d => [d.date, d.total]))
  const thisMonth = startOfMonth(today)
  const days = getDaysInMonth(thisMonth)
  const todayDay = getDate(today)
  const current = cumulativeByDay(thisMonth, byDate)
  const previous = Array.from({ length: monthsBack }, (_, i) =>
    cumulativeByDay(subMonths(thisMonth, i + 1), byDate),
  )
  const budget = Math.max(freeMoney, 0)

  return Array.from({ length: days }, (_, i) => {
    const day = i + 1
    const avg = previous.reduce((sum, m) => sum + m[Math.min(day, m.length) - 1], 0) / (monthsBack || 1)
    return {
      label: String(day),
      allowance: (budget * day) / days,
      actual: day <= todayDay ? current[i] : null,
      average: monthsBack > 0 ? avg : null,
    }
  })
}
