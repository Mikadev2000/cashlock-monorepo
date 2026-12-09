import { useRef, useState } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { useDismissOnOutside } from './useDismissOnOutside'

function Dropdown() {
  const [isOpen, setIsOpen] = useState(true)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const dropdownRef = useRef<HTMLDivElement>(null)
  useDismissOnOutside(isOpen, setIsOpen, triggerRef, dropdownRef)

  return (
    <>
      <button ref={triggerRef}>Trigger</button>
      {isOpen && (
        <div ref={dropdownRef} role="menu">
          <button>Option</button>
        </div>
      )}
      <p>Outside</p>
    </>
  )
}

describe('useDismissOnOutside', () => {
  it('stays open on clicks inside the dropdown or on its trigger', async () => {
    const user = userEvent.setup()
    render(<Dropdown />)

    await user.click(screen.getByText('Option'))
    await user.click(screen.getByText('Trigger'))

    expect(screen.getByRole('menu')).toBeInTheDocument()
  })

  it('closes on an outside click', async () => {
    const user = userEvent.setup()
    render(<Dropdown />)

    await user.click(screen.getByText('Outside'))

    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
  })

  it('closes on Escape and returns focus to the trigger', async () => {
    const user = userEvent.setup()
    render(<Dropdown />)

    await user.keyboard('{Escape}')

    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
    expect(screen.getByText('Trigger')).toHaveFocus()
  })
})
