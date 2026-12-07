import { describe, expect, it } from 'vitest'
import { compareByDateThenCreated } from './transactionDateColumn'

const tx = (date: string, createdAt: string) => ({ date, createdAt })

describe('compareByDateThenCreated', () => {
  it('orders by transaction date before logged time', () => {
    const backdated = tx('2026-12-01', '2026-12-07T12:00:00Z')
    const today = tx('2026-12-07', '2026-12-07T09:00:00Z')
    expect(compareByDateThenCreated(backdated, today)).toBeLessThan(0)
  })

  it('orders same-day entries by logged time', () => {
    const first = tx('2026-12-07', '2026-12-07T09:00:00Z')
    const second = tx('2026-12-07', '2026-12-07T10:00:00Z')
    expect(compareByDateThenCreated(first, second)).toBeLessThan(0)
    expect(compareByDateThenCreated(second, first)).toBeGreaterThan(0)
  })

  it('handles timestamps with different fractional precision', () => {
    const whole = tx('2026-12-07', '2026-12-07T09:00:00Z')
    const fraction = tx('2026-12-07', '2026-12-07T09:00:00.123Z')
    expect(compareByDateThenCreated(whole, fraction)).toBeLessThan(0)
  })
})
