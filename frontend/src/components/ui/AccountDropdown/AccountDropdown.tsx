import { useState, useRef, useEffect, useCallback } from 'react'
import { createPortal } from 'react-dom'
import { Check, ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'
import './AccountDropdown.scss'

interface AccountDropdownProps {
  cards: string[]
  selected: string | null
  onSelect: (card: string | null) => void
}

export function AccountDropdown({ cards, selected, onSelect }: AccountDropdownProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [dropdownStyle, setDropdownStyle] = useState<React.CSSProperties>({})
  const triggerRef = useRef<HTMLButtonElement>(null)
  const dropdownRef = useRef<HTMLDivElement>(null)

  const open = useCallback(() => {
    if (triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect()
      setDropdownStyle({
        top: rect.bottom + 4,
        left: rect.left,
        minWidth: Math.max(rect.width, 160),
      })
    }
    setIsOpen(true)
  }, [])

  useEffect(() => {
    if (!isOpen) return
    const onMouseDown = (e: MouseEvent) => {
      if (
        !dropdownRef.current?.contains(e.target as Node) &&
        !triggerRef.current?.contains(e.target as Node)
      ) {
        setIsOpen(false)
      }
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false)
        triggerRef.current?.focus()
      }
    }
    document.addEventListener('mousedown', onMouseDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onMouseDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [isOpen])

  return (
    <>
      <button
        ref={triggerRef}
        className={cn(
          'account-dropdown__trigger',
          isOpen && 'account-dropdown__trigger--open',
        )}
        onClick={() => (isOpen ? setIsOpen(false) : open())}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
      >
        <span>{selected ?? 'All Cards'}</span>
        <ChevronDown className="account-dropdown__trigger-icon" />
      </button>

      {isOpen &&
        createPortal(
          <div
            ref={dropdownRef}
            className="account-dropdown__popup"
            style={{ position: 'fixed', ...dropdownStyle }}
            role="listbox"
          >
            <div className="account-dropdown__list">
              <button
                className={cn(
                  'account-dropdown__item',
                  selected === null && 'account-dropdown__item--selected',
                )}
                onClick={() => { onSelect(null); setIsOpen(false) }}
                role="option"
                aria-selected={selected === null}
              >
                <span className="account-dropdown__check">
                  {selected === null && <Check />}
                </span>
                All Cards
              </button>
              {cards.map((card) => (
                <button
                  key={card}
                  className={cn(
                    'account-dropdown__item',
                    selected === card && 'account-dropdown__item--selected',
                  )}
                  onClick={() => { onSelect(card); setIsOpen(false) }}
                  role="option"
                  aria-selected={selected === card}
                >
                  <span className="account-dropdown__check">
                    {selected === card && <Check />}
                  </span>
                  {card}
                </button>
              ))}
            </div>
          </div>,
          document.body,
        )}
    </>
  )
}
