import { useState } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { Bill } from '@/api/forecast'
import { BillPicker } from './BillPicker'

vi.mock('@/api/reference', () => ({
  useCategories: () => ({
    data: [
      {
        id: 'cat-home',
        name: 'Home',
        icon: '🏠',
        color: null,
        excludeFromAnalytics: false,
        subcategories: [{ id: 'sub-rent', name: 'Rent', icon: '🔑', excludeFromAnalytics: false }],
      },
    ],
  }),
  useBrands: () => ({
    data: [
      { id: 'brand-spotify', name: 'Spotify', categoryId: null, logo: null, color: '#1db954', isDefault: false, isArchived: false },
      { id: 'brand-old', name: 'Retired', categoryId: null, logo: null, color: null, isDefault: false, isArchived: true },
    ],
  }),
}))

function Harness({ onBill }: Readonly<{ onBill: (b: Bill) => void }>) {
  const [bill, setBill] = useState<Bill>({ id: 'b1', name: '', amount: 10 })
  return (
    <BillPicker
      bill={bill}
      onChange={patch => {
        const next = { ...bill, ...patch }
        setBill(next)
        onBill(next)
      }}
    />
  )
}

describe('BillPicker', () => {
  it('treats typed text as a custom bill with no link', async () => {
    const user = userEvent.setup()
    const onBill = vi.fn()
    render(<Harness onBill={onBill} />)

    await user.type(screen.getByRole('combobox', { name: 'Bill name' }), 'Gym')

    expect(onBill).toHaveBeenLastCalledWith(
      expect.objectContaining({ name: 'Gym', categoryId: null, subcategoryId: null, brandId: null }),
    )
  })

  it('links the bill and takes the name when an option is picked', async () => {
    const user = userEvent.setup()
    const onBill = vi.fn()
    render(<Harness onBill={onBill} />)

    await user.click(screen.getByRole('combobox', { name: 'Bill name' }))
    await user.click(await screen.findByRole('option', { name: /Home › Rent/ }))

    expect(onBill).toHaveBeenLastCalledWith(
      expect.objectContaining({ name: 'Rent', subcategoryId: 'sub-rent', categoryId: null, brandId: null }),
    )
    expect(screen.getByRole('combobox', { name: 'Bill name' })).toHaveValue('Rent')
  })

  it('filters options by what is typed and hides archived brands', async () => {
    const user = userEvent.setup()
    render(<Harness onBill={vi.fn()} />)

    await user.type(screen.getByRole('combobox', { name: 'Bill name' }), 'spo')

    expect(await screen.findByRole('option', { name: /Spotify/ })).toBeInTheDocument()
    expect(screen.queryByRole('option', { name: /Rent/ })).not.toBeInTheDocument()

    await user.clear(screen.getByRole('combobox', { name: 'Bill name' }))
    await user.type(screen.getByRole('combobox', { name: 'Bill name' }), 'Ret')
    expect(screen.queryByRole('option', { name: /Retired/ })).not.toBeInTheDocument()
  })
})
