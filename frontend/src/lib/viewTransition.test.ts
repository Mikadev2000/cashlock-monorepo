import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { withViewTransition } from './viewTransition'

function stubReducedMotion(reduce: boolean) {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: reduce && query === '(prefers-reduced-motion: reduce)',
    media: query,
  }))
}

function stubStartViewTransition() {
  const start = vi.fn((callback: () => void) => {
    callback()
    return {} as ViewTransition
  })
  Object.defineProperty(document, 'startViewTransition', {
    value: start,
    configurable: true,
    writable: true,
  })
  return start
}

describe('withViewTransition', () => {
  beforeEach(() => {
    stubReducedMotion(false)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    Reflect.deleteProperty(document, 'startViewTransition')
  })

  it('runs the update directly when View Transitions are unsupported', () => {
    const update = vi.fn()
    withViewTransition(update)
    expect(update).toHaveBeenCalledOnce()
  })

  it('runs the update inside a View Transition when supported', () => {
    const start = stubStartViewTransition()
    const update = vi.fn()
    withViewTransition(update)
    expect(start).toHaveBeenCalledOnce()
    expect(update).toHaveBeenCalledOnce()
  })

  it('skips the transition when `when` is false', () => {
    const start = stubStartViewTransition()
    const update = vi.fn()
    withViewTransition(update, { when: false })
    expect(start).not.toHaveBeenCalled()
    expect(update).toHaveBeenCalledOnce()
  })

  it('skips the transition when the user prefers reduced motion', () => {
    stubReducedMotion(true)
    const start = stubStartViewTransition()
    const update = vi.fn()
    withViewTransition(update)
    expect(start).not.toHaveBeenCalled()
    expect(update).toHaveBeenCalledOnce()
  })
})
