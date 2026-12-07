import { afterEach, describe, expect, it, vi } from 'vitest'
import { todayLocalISO } from './dates'

describe('todayLocalISO', () => {
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllEnvs()
  })

  it('returns the local date just after midnight in BST', () => {
    vi.stubEnv('TZ', 'Europe/London')
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-06-14T23:30:00Z')) // 00:30 on the 15th in London

    expect(todayLocalISO()).toBe('2026-06-15')
  })
})
