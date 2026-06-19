import { useState, useRef, useEffect, useCallback } from 'react'
import { createPortal } from 'react-dom'
import { Check, ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'
import './AccountDropdown.scss'

export interface AccountOption {
  id: string
  name: string
}

interface AccountDropdownProps {
  accounts: AccountOption[]
  selectedId: string | null
  onSelect: (id: string | null) => void
}

export function AccountDropdown({ accounts = [], selectedId, onSelect }: AccountDropdownProps) {
  const selectedName = accounts.find(a => a.id === selectedId)?.name ?? null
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
        <span>{selectedName ?? 'All Accounts'}</span>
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
                  selectedId === null && 'account-dropdown__item--selected',
                )}
                onClick={() => { onSelect(null); setIsOpen(false) }}
                role="option"
                aria-selected={selectedId === null}
              >
                <span className="account-dropdown__check">
                  {selectedId === null && <Check />}
                </span>
                All Accounts
              </button>
              {accounts.map((account) => (
                <button
                  key={account.id}
                  className={cn(
                    'account-dropdown__item',
                    selectedId === account.id && 'account-dropdown__item--selected',
                  )}
                  onClick={() => { onSelect(account.id); setIsOpen(false) }}
                  role="option"
                  aria-selected={selectedId === account.id}
                >
                  <span className="account-dropdown__check">
                    {selectedId === account.id && <Check />}
                  </span>
                  {account.name}
                </button>
              ))}
            </div>
          </div>,
          document.body,
        )}
    </>
  )
}
