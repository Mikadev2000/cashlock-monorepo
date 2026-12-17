import { describe, expect, it } from 'vitest'
import {
  formatPeriodLabel, formatPeriodShort, periodDayIndex, periodKeyFor, periodLength, periodRange,
  shiftPeriod, yearStart,
} from './periods'

const d = (y: number, m: number, day: number) => new Date(y, m - 1, day)

describe('periods', () => {
  it('start day 1 gives calendar months', () => {
    expect(periodRange({ year: 2026, month: 11 }, 1)).toEqual({ from: '2026-11-01', to: '2026-11-30' })
    expect(periodKeyFor(d(2026, 11, 30), 1)).toEqual({ year: 2026, month: 11 })
    expect(formatPeriodLabel({ year: 2026, month: 11 }, 1)).toBe('November 2026')
    expect(formatPeriodShort({ year: 2026, month: 11 }, 1)).toBe('Nov')
  })

  it('keys a period by the month it starts in', () => {
    expect(periodRange({ year: 2026, month: 11 }, 15)).toEqual({ from: '2026-11-15', to: '2026-12-14' })
    expect(periodKeyFor(d(2026, 11, 14), 15)).toEqual({ year: 2026, month: 10 })
    expect(periodKeyFor(d(2026, 11, 15), 15)).toEqual({ year: 2026, month: 11 })
    expect(periodKeyFor(d(2026, 12, 14), 15)).toEqual({ year: 2026, month: 11 })
  })

  it('runs the December period into the next year', () => {
    expect(periodRange({ year: 2026, month: 12 }, 15)).toEqual({ from: '2026-12-15', to: '2027-01-14' })
    expect(periodKeyFor(d(2027, 1, 3), 15)).toEqual({ year: 2026, month: 12 })
    expect(formatPeriodLabel({ year: 2026, month: 12 }, 15)).toBe('15 Dec 2026 – 14 Jan 2027')
    expect(formatPeriodLabel({ year: 2026, month: 11 }, 15)).toBe('15 Nov – 14 Dec 2026')
    expect(yearStart(2027, 15)).toEqual(d(2027, 1, 15))
  })

  it('falls back to the last day of shorter months', () => {
    expect(periodRange({ year: 2027, month: 2 }, 31)).toEqual({ from: '2027-02-28', to: '2027-03-30' })
    expect(periodRange({ year: 2028, month: 2 }, 31).from).toBe('2028-02-29')
    expect(periodKeyFor(d(2027, 2, 27), 31)).toEqual({ year: 2027, month: 1 })
    expect(periodKeyFor(d(2027, 4, 30), 31)).toEqual({ year: 2027, month: 4 })
  })

  it('counts days within a period', () => {
    const nov = { year: 2026, month: 11 }
    expect(periodLength(nov, 15)).toBe(30)
    expect(periodDayIndex(d(2026, 11, 15), nov, 15)).toBe(1)
    expect(periodDayIndex(d(2026, 12, 3), nov, 15)).toBe(19)
  })

  it('shifts across years', () => {
    expect(shiftPeriod({ year: 2026, month: 1 }, -1)).toEqual({ year: 2025, month: 12 })
    expect(shiftPeriod({ year: 2026, month: 12 }, 1)).toEqual({ year: 2027, month: 1 })
  })
})
