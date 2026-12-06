import { describe, expect, it } from 'vitest'
import { computeForecast, parseAmount } from './forecastMath'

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
      bills: [
        { id: '1', name: 'Rent', amount: 1200 },
        { id: '2', name: 'Phone', amount: 0 },
      ],
    })

    expect(result).toMatchObject({ totalIncome: 2500, totalBills: 1200, freeMoney: 1300, isNegative: false })
    expect(result.perWeek).toBeCloseTo(1300 / 4.33)
    expect(result.perDay).toBeCloseTo(1300 / 30)
  })

  it('flags a shortfall when bills exceed income', () => {
    const result = computeForecast({
      baseIncome: 100,
      additionalIncome: 0,
      bills: [{ id: '1', name: 'Rent', amount: 150 }],
    })

    expect(result).toMatchObject({ freeMoney: -50, isNegative: true })
  })
})
