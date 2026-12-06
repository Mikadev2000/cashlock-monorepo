import { act, renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { useEmojiIcon } from './useEmojiIcon'

function setup(initialIcon = '') {
  const setName = vi.fn()
  const { result } = renderHook(() => useEmojiIcon(initialIcon, setName))
  return { result, setName }
}

describe('useEmojiIcon', () => {
  it('passes the name through and suggests an icon for it', () => {
    const { result, setName } = setup()

    act(() => result.current.handleNameChange('Coffee'))

    expect(setName).toHaveBeenCalledWith('Coffee')
    expect(result.current.icon).toBe('☕')
  })

  it('updates its own suggestion as the name changes', () => {
    const { result } = setup()

    act(() => result.current.handleNameChange('Coffee'))
    act(() => result.current.handleNameChange('Pizza'))

    expect(result.current.icon).toBe('🍕')
  })

  it('never overwrites an icon the user already has', () => {
    const { result } = setup('🎉')

    act(() => result.current.handleNameChange('Coffee'))

    expect(result.current.icon).toBe('🎉')
  })

  it('keeps only the first emoji and ignores plain text', () => {
    const { result } = setup()

    act(() => result.current.handleIconChange('🍕🍔'))
    act(() => result.current.handleIconChange('a'))

    expect(result.current.icon).toBe('🍕')
  })

  it('clears the icon on reset', () => {
    const { result } = setup('🎉')

    act(() => result.current.resetIcon())

    expect(result.current.icon).toBe('')
  })
})
