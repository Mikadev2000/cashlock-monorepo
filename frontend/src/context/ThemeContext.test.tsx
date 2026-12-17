import { useMemo } from 'react'
import { beforeEach, describe, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { ThemeProvider, useTheme } from './ThemeContext'

/** Reads the DOM during render, the way the charts resolve their colour tokens. */
function Consumer() {
  const { theme, toggleTheme } = useTheme()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const modeAtRender = useMemo(() => document.documentElement.dataset.mode, [theme])
  return <button onClick={toggleTheme}>{`${theme}/${modeAtRender}`}</button>
}

describe('ThemeProvider', () => {
  beforeEach(() => {
    localStorage.clear()
    document.documentElement.dataset.mode = 'light'
  })

  it('updates data-mode before consumers re-render', () => {
    render(<ThemeProvider><Consumer /></ThemeProvider>)
    const button = screen.getByRole('button')
    expect(button).toHaveTextContent('light/light')

    fireEvent.click(button)
    expect(button).toHaveTextContent('dark/dark')

    fireEvent.click(button)
    expect(button).toHaveTextContent('light/light')
  })

  it('remembers the chosen theme', () => {
    render(<ThemeProvider><Consumer /></ThemeProvider>)
    fireEvent.click(screen.getByRole('button'))
    expect(localStorage.getItem('theme')).toBe('dark')
  })
})
