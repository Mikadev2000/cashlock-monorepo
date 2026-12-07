import { renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { useIdempotencyKey } from './useIdempotencyKey'

const setup = () => renderHook(() => useIdempotencyKey()).result.current

describe('useIdempotencyKey', () => {
  it('reuses the key while the payload is unchanged', () => {
    const { keyFor } = setup()
    expect(keyFor({ amount: 5 })).toBe(keyFor({ amount: 5 }))
  })

  it('issues a new key when the payload changes', () => {
    const { keyFor } = setup()
    expect(keyFor({ amount: 5 })).not.toBe(keyFor({ amount: 6 }))
  })

  it('issues a new key for the same payload after clear', () => {
    const { keyFor, clear } = setup()
    const first = keyFor({ amount: 5 })
    clear()
    expect(keyFor({ amount: 5 })).not.toBe(first)
  })
})
