import { useState, useRef, useEffect, useCallback, useMemo } from 'react'
import { createPortal } from 'react-dom'
import { Check, ChevronDown } from 'lucide-react'
import { format, getYear, getMonth } from 'date-fns'
import { cn } from '@/lib/utils'
import './PeriodDropdown.scss'

export interface PeriodOption {
  year: number
  month: number // 1-indexed
}

interface PeriodDropdownProps {
  selected: PeriodOption
  onSelect: (period: PeriodOption) => void
}

export function PeriodDropdown({ selected, onSelect }: PeriodDropdownProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [dropdownStyle, setDropdownStyle] = useState<React.CSSProperties>({})
  const triggerRef = useRef<HTMLButtonElement>(null)
  const dropdownRef = useRef<HTMLDivElement>(null)

  const today = useMemo(() => new Date(), [])
  const todayYear  = getYear(today)
  const todayMonth = getMonth(today) + 1

  const months = useMemo<PeriodOption[]>(() => {
    const result: PeriodOption[] = []
    const cursor = new Date(todayYear, todayMonth - 1, 1)
    for (let i = 0; i < 24; i++) {
      result.push({ year: getYear(cursor), month: getMonth(cursor) + 1 })
      cursor.setMonth(cursor.getMonth() - 1)
    }
    return result
  }, [todayYear, todayMonth])

  const open = useCallback(() => {
    if (triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect()
      setDropdownStyle({
        top: rect.bottom + 4,
        left: rect.left,
        minWidth: Math.max(rect.width, 220),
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

  const triggerLabel = format(new Date(selected.year, selected.month - 1, 1), 'MMMM yyyy')

  return (
    <>
      <button
        ref={triggerRef}
        className={cn(
          'period-dropdown__trigger',
          isOpen && 'period-dropdown__trigger--open',
        )}
        onClick={() => (isOpen ? setIsOpen(false) : open())}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
      >
        <span>{triggerLabel}</span>
        <ChevronDown className="period-dropdown__trigger-icon" />
      </button>

      {isOpen &&
        createPortal(
          <div
            ref={dropdownRef}
            className="period-dropdown__popup"
            style={{ position: 'fixed', ...dropdownStyle }}
            role="listbox"
          >
            <div className="period-dropdown__list">
              {months.map((option) => {
                const isSelected = option.year === selected.year && option.month === selected.month
                const isCurrent  = option.year === todayYear && option.month === todayMonth
                const monthDate  = new Date(option.year, option.month - 1, 1)
                const label = isCurrent
                  ? `This Month · ${format(monthDate, 'MMMM yyyy')}`
                  : format(monthDate, 'MMMM yyyy')
                return (
                  <button
                    key={`${option.year}-${option.month}`}
                    className={cn(
                      'period-dropdown__item',
                      isSelected && 'period-dropdown__item--selected',
                    )}
                    onClick={() => { onSelect(option); setIsOpen(false) }}
                    role="option"
                    aria-selected={isSelected}
                  >
                    <span className="period-dropdown__check">
                      {isSelected && <Check />}
                    </span>
                    {label}
                  </button>
                )
              })}
            </div>
          </div>,
          document.body,
        )}
    </>
  )
}
