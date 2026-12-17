import { describe, expect, it } from 'vitest'
import {
  buildCashFlowSeries,
  computeForecast,
  describeBillActivity,
  parseAmount,
  percentOf,
} from './forecastMath'

describe('parseAmount', () => {
  it('parses numeric strings', () => {
    expect(parseAmount('12.5')).toBe(12.5)
  })

  it('falls back to 0 for empty or invalid input', () => {
    expect(parseAmount('')).toBe(0)
    expect(parseAmount('abc')).toBe(0)
  })
})

describe('computeForecast', () => {
  it('derives totals and spending allowances', () => {
    const result = computeForecast({
      baseIncome: 2000,
      additionalIncome: 500,
      incomes: [],
      bills: [
        { id: '1', name: 'Rent', amount: 1200 },
        { id: '2', name: 'Phone', amount: 0 },
      ],
    })

    expect(result).toMatchObject({ totalIncome: 2500, totalBills: 1200, freeMoney: 1300, isNegative: false })
    expect(result.perWeek).toBeCloseTo(1300 / 4.33)
    expect(result.perDay).toBeCloseTo(1300 / 30)
  })

  it('adds extra income streams to the total', () => {
    const result = computeForecast({
      baseIncome: 2000,
      additionalIncome: 100,
      incomes: [
        { id: 'a', name: 'Freelance', amount: 250 },
        { id: 'b', name: 'Gift', amount: 0 },
      ],
      bills: [{ id: '1', name: 'Rent', amount: 1000 }],
    })

    expect(result).toMatchObject({ totalIncome: 2350, additionalTotal: 350, freeMoney: 1350 })
  })

  it('flags a shortfall when bills exceed income', () => {
    const result = computeForecast({
      baseIncome: 100,
      additionalIncome: 0,
      incomes: [],
      bills: [{ id: '1', name: 'Rent', amount: 150 }],
    })

    expect(result).toMatchObject({ freeMoney: -50, isNegative: true })
  })
})

describe('percentOf', () => {
  it('returns a clamped percentage and 0 without income', () => {
    expect(percentOf(250, 1000)).toBe(25)
    expect(percentOf(2000, 1000)).toBe(100)
    expect(percentOf(-5, 1000)).toBe(0)
    expect(percentOf(100, 0)).toBe(0)
  })
})

describe('describeBillActivity', () => {
  const today = new Date(2026, 11, 9) // 9 Dec 2026

  it('reports when nothing matches yet', () => {
    expect(describeBillActivity(null, today)).toEqual({ addedThisMonth: false, text: 'No matching transaction yet' })
  })

  it('marks a transaction from this month', () => {
    expect(describeBillActivity('2026-12-03', today)).toEqual({ addedThisMonth: true, text: 'Added 3 Dec' })
  })

  it('counts calendar months for older transactions', () => {
    expect(describeBillActivity('2026-11-30', today)).toEqual({ addedThisMonth: false, text: 'Added 30 Nov · 1 month ago' })
    expect(describeBillActivity('2026-09-12', today)).toEqual({ addedThisMonth: false, text: 'Added 12 Sep · 3 months ago' })
  })
})

describe('buildCashFlowSeries', () => {
  const today = new Date(2026, 11, 3) // 3 Dec 2026 (31 days)
  const sums = [
    { date: '2026-12-01', total: 10 },
    { date: '2026-12-03', total: 5 },
    // previous three months each spend 30 on their 2nd day
    { date: '2026-11-02', total: 30 },
    { date: '2026-10-02', total: 30 },
    { date: '2026-09-02', total: 30 },
  ]
  const series = buildCashFlowSeries(310, today, sums)

  it('has one point per day of the month', () => {
    expect(series).toHaveLength(31)
    expect(series[0].label).toBe('1')
  })

  it('spreads free money evenly and caps at the full amount', () => {
    expect(series[0].allowance).toBeCloseTo(10)
    expect(series[30].allowance).toBeCloseTo(310)
  })

  it('accumulates actual spending only up to today', () => {
    expect(series.slice(0, 3).map(p => p.actual)).toEqual([10, 10, 15])
    expect(series[3].actual).toBeNull()
  })

  it('averages the previous months at the same day, carrying totals forward', () => {
    expect(series[0].average).toBe(0)
    expect(series[1].average).toBe(30)
    expect(series[30].average).toBe(30)
  })

  it('treats a shortfall as a zero allowance', () => {
    expect(buildCashFlowSeries(-50, today, [])[10].allowance).toBe(0)
  })
})

describe('pay-cycle months (start day 15)', () => {
  const today = new Date(2026, 11, 3) // 3 Dec 2026: inside the 15 Nov – 14 Dec period

  it('counts months by pay period for bill activity', () => {
    expect(describeBillActivity('2026-11-20', today, 15)).toEqual({ addedThisMonth: true, text: 'Added 20 Nov' })
    expect(describeBillActivity('2026-11-14', today, 15)).toEqual({ addedThisMonth: false, text: 'Added 14 Nov · 1 month ago' })
  })

  it('runs the cash-flow series over the pay period', () => {
    const sums = [
      { date: '2026-11-14', total: 99 }, // previous period: not in this one
      { date: '2026-11-15', total: 10 },
      { date: '2026-12-03', total: 5 },
      { date: '2026-10-16', total: 30 }, // previous periods' 2nd day
      { date: '2026-09-16', total: 30 },
      { date: '2026-08-16', total: 30 },
    ]
    const series = buildCashFlowSeries(300, today, sums, 3, 15)

    expect(series).toHaveLength(30) // 15 Nov – 14 Dec
    expect(series[0]).toMatchObject({ label: '15 Nov', dateLabel: '15 Nov', actual: 10 })
    expect(series[18]).toMatchObject({ label: '3 Dec', actual: 15 }) // today, day 19
    expect(series[19].actual).toBeNull()
    expect(series[1].average).toBe(30)
    expect(series[29].allowance).toBeCloseTo(300)
  })
})
