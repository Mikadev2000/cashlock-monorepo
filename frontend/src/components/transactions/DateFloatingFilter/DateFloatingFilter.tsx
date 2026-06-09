import { useState, useRef, useEffect } from 'react'
import { subDays, format } from 'date-fns'
import { createPortal } from 'react-dom'
import type { CustomFloatingFilterProps } from 'ag-grid-react'
import { Filter, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogPopup,
  DialogPortal,
  DialogTitle,
} from '@/components/ui/Dialog/Dialog'
import { Button } from '@/components/ui/Button/Button'
import { Input } from '@/components/ui/Input/Input'
import './DateFloatingFilter.scss'

type Preset = 'last24h' | 'lastWeek' | 'lastMonth'

const PRESETS: { value: Preset; label: string; days: number }[] = [
  { value: 'last24h',   label: 'Last 24 Hours', days: 1  },
  { value: 'lastWeek',  label: 'Last Week',     days: 7  },
  { value: 'lastMonth', label: 'Last Month',    days: 30 },
]

function todayStr() {
  return format(new Date(), 'yyyy-MM-dd')
}

function presetModel(days: number) {
  const to   = todayStr()
  const from = format(subDays(new Date(), days), 'yyyy-MM-dd')
  return { filterType: 'date', type: 'inRange', dateFrom: `${from} 00:00:00`, dateTo: `${to} 23:59:59` }
}

function getLabel(model: unknown, activePreset: Preset | null): string {
  if (!model) return 'Date'
  if (activePreset) return PRESETS.find(p => p.value === activePreset)!.label
  const m = model as Record<string, unknown>
  const from = (m.dateFrom as string | null)?.slice(0, 10) ?? ''
  const to   = (m.dateTo   as string | null)?.slice(0, 10) ?? ''
  if (from && to) return `${from} – ${to}`
  if (from) return `From ${from}`
  return 'Date'
}

export function DateFloatingFilter(props: CustomFloatingFilterProps) {
  const [isOpen, setIsOpen]               = useState(false)
  const [dropdownStyle, setDropdownStyle] = useState<React.CSSProperties>({})
  const [activePreset, setActivePreset]   = useState<Preset | null>(null)
  const [modalOpen, setModalOpen]         = useState(false)
  const [customFrom, setCustomFrom]       = useState('')
  const [customTo, setCustomTo]           = useState('')

  const triggerRef  = useRef<HTMLButtonElement>(null)
  const dropdownRef = useRef<HTMLDivElement>(null)

  const isActive = props.model !== null
  const label    = getLabel(props.model, activePreset)

  useEffect(() => {
    if (!props.model) setActivePreset(null)
  }, [props.model])

  function open() {
    if (triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect()
      setDropdownStyle({
        top: rect.bottom + 4,
        left: rect.left,
        minWidth: Math.max(rect.width, 200),
      })
    }
    setIsOpen(true)
  }

  useEffect(() => {
    if (!isOpen) return
    const onMouseDown = (e: MouseEvent) => {
      if (
        !dropdownRef.current?.contains(e.target as Node) &&
        !triggerRef.current?.contains(e.target as Node)
      ) setIsOpen(false)
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setIsOpen(false); triggerRef.current?.focus() }
    }
    document.addEventListener('mousedown', onMouseDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onMouseDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [isOpen])

  function applyPreset(preset: typeof PRESETS[number]) {
    setActivePreset(preset.value)
    props.onModelChange(presetModel(preset.days))
    setIsOpen(false)
  }

  function openCustomModal() {
    if (props.model && !activePreset) {
      const m = props.model as Record<string, unknown>
      setCustomFrom((m.dateFrom as string | null)?.slice(0, 10) ?? '')
      setCustomTo((m.dateTo   as string | null)?.slice(0, 10) ?? '')
    } else {
      setCustomFrom('')
      setCustomTo('')
    }
    setIsOpen(false)
    setModalOpen(true)
  }

  function applyCustom() {
    if (!customFrom && !customTo) return
    setActivePreset(null)
    props.onModelChange({
      filterType: 'date',
      type: 'inRange',
      dateFrom: customFrom ? `${customFrom} 00:00:00` : null,
      dateTo:   customTo   ? `${customTo} 23:59:59`   : null,
    })
    setModalOpen(false)
  }

  function handleClear() {
    setActivePreset(null)
    props.onModelChange(null)
    setIsOpen(false)
  }

  return (
    <div className="date-floating-filter">
      <button
        ref={triggerRef}
        onClick={() => (isOpen ? setIsOpen(false) : open())}
        className={cn(
          'date-floating-filter__button',
          isActive && 'date-floating-filter__button--active',
        )}
        aria-label="Open date filter"
      >
        <span className="date-floating-filter__button__label">{label}</span>
        <Filter />
      </button>

      {isOpen && createPortal(
        <div
          ref={dropdownRef}
          className="date-floating-filter__dropdown animate-in slide-in-from-top"
          style={{ position: 'fixed', ...dropdownStyle }}
        >
          <div className="date-floating-filter__options">
            {PRESETS.map(preset => (
              <button
                key={preset.value}
                className={cn(
                  'date-floating-filter__option',
                  activePreset === preset.value && 'date-floating-filter__option--active',
                )}
                onClick={() => applyPreset(preset)}
              >
                {preset.label}
              </button>
            ))}

            <div className="date-floating-filter__inner-divider" />

            <button
              className={cn(
                'date-floating-filter__option',
                isActive && !activePreset && 'date-floating-filter__option--active',
              )}
              onClick={openCustomModal}
            >
              Custom Range…
            </button>
          </div>

          <div className="date-floating-filter__divider" />

          <div className="date-floating-filter__footer">
            <button
              className="date-floating-filter__clear"
              onClick={handleClear}
              disabled={!isActive}
            >
              Clear Filter
            </button>
          </div>
        </div>,
        document.body,
      )}

      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogPortal>
          <DialogBackdrop />
          <div className="date-floating-filter__modal-overlay">
            <DialogPopup className="date-floating-filter__modal-popup">
              <div className="add-transaction-modal">
                <div className="add-transaction-modal__header">
                  <DialogTitle>Custom Date Range</DialogTitle>
                  <DialogClose render={
                    <button className="add-transaction-modal__close-btn" aria-label="Close">
                      <X size={16} />
                    </button>
                  } />
                </div>
                <div className="add-transaction-modal__content">
                  <div className="add-transaction-modal__field">
                    <label className="add-transaction-modal__label">From</label>
                    <Input
                      type="date"
                      value={customFrom}
                      onChange={e => setCustomFrom(e.target.value)}
                    />
                  </div>
                  <div className="add-transaction-modal__field">
                    <label className="add-transaction-modal__label">To</label>
                    <Input
                      type="date"
                      value={customTo}
                      onChange={e => setCustomTo(e.target.value)}
                    />
                  </div>
                </div>
                <div className="add-transaction-modal__footer">
                  <div className="add-transaction-modal__footer-actions">
                    <DialogClose render={<Button variant="outline" size="sm">Cancel</Button>} />
                    <Button size="sm" onClick={applyCustom} disabled={!customFrom && !customTo}>
                      Apply
                    </Button>
                  </div>
                </div>
              </div>
            </DialogPopup>
          </div>
        </DialogPortal>
      </Dialog>
    </div>
  )
}
