import { useState, useRef, useCallback, useMemo } from 'react'
import { useDismissOnOutside } from '@/hooks/useDismissOnOutside'
import { createPortal } from 'react-dom'
import { Check, ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'
import { usePayPeriod } from '@/hooks/usePayPeriod'
import { formatPeriodLabel, isSamePeriod, shiftPeriod, type PeriodKey } from '@/lib/periods'
import './PeriodDropdown.scss'

/** A budgeting period, keyed by the month it starts in (see `@/lib/periods`). */
export type PeriodOption = PeriodKey

interface PeriodDropdownProps {
  selected: PeriodOption
  onSelect: (period: PeriodOption) => void
}

export function PeriodDropdown({ selected, onSelect }: PeriodDropdownProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [dropdownStyle, setDropdownStyle] = useState<React.CSSProperties>({})
  const triggerRef = useRef<HTMLButtonElement>(null)
  const dropdownRef = useRef<HTMLDivElement>(null)

  const { startDay, current } = usePayPeriod()

  const months = useMemo<PeriodOption[]>(
    () => Array.from({ length: 24 }, (_, i) => shiftPeriod(current, -i)),
    [current],
  )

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

  useDismissOnOutside(isOpen, setIsOpen, triggerRef, dropdownRef)

  const triggerLabel = formatPeriodLabel(selected, startDay)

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
                const isSelected = isSamePeriod(option, selected)
                const periodLabel = formatPeriodLabel(option, startDay)
                const label = isSamePeriod(option, current) ? `This Month · ${periodLabel}` : periodLabel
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
