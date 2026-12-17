import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { PayCycleCard } from './PayCycleCard'

const mutate = vi.fn()
let startDay = 1

vi.mock('@/api/settings', () => ({
  DEFAULT_SETTINGS: { monthStartDay: 1 },
  useSettings: () => ({ data: { monthStartDay: startDay } }),
  useUpdateSettings: () => ({ mutate, isPending: false, isError: false, isSuccess: false, reset: vi.fn() }),
}))

describe('PayCycleCard', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 11, 16)) // 16 Dec 2026
  })

  afterEach(() => {
    vi.useRealTimers()
    mutate.mockReset()
    startDay = 1
  })

  it('shows the saved day and calendar months by default', () => {
    render(<PayCycleCard />)

    expect(screen.getByRole('radio', { name: '1' })).toHaveAttribute('aria-checked', 'true')
    expect(screen.getByText('December 2026')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Save Start Day' })).toBeDisabled()
  })

  it('previews and saves a new start day', async () => {
    const user = userEvent.setup()
    render(<PayCycleCard />)

    await user.click(screen.getByRole('radio', { name: '15' }))

    expect(screen.getByText(/Months start on the 15th/)).toBeInTheDocument()
    expect(screen.getByText('15 Dec 2026 – 14 Jan 2027')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Save Start Day' }))
    expect(mutate).toHaveBeenCalledWith({ monthStartDay: 15 }, expect.anything())
  })

  it('explains what happens to days past the end of short months', async () => {
    const user = userEvent.setup()
    render(<PayCycleCard />)

    await user.click(screen.getByRole('radio', { name: '31' }))

    expect(screen.getByText(/starts on the last day instead/)).toBeInTheDocument()
  })
})
