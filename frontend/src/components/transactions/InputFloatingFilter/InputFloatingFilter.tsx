import { useState, useRef, useEffect } from 'react'
import { createPortal } from 'react-dom'
import type { CustomFloatingFilterProps } from 'ag-grid-react'
import { Filter } from 'lucide-react'
import { cn } from '@/lib/utils'
import './InputFloatingFilter.scss'

const TEXT_COMPARATORS = [
  { value: 'contains',    label: 'Contains' },
  { value: 'notContains', label: 'Does Not Contain' },
  { value: 'equals',      label: 'Equals' },
  { value: 'notEqual',    label: 'Does Not Equal' },
  { value: 'startsWith',  label: 'Starts With' },
  { value: 'endsWith',    label: 'Ends With' },
  { value: 'blank',       label: 'Blank' },
  { value: 'notBlank',    label: 'Not Blank' },
]

const DATE_COMPARATORS = [
  { value: 'equals',             label: 'Equals' },
  { value: 'notEqual',           label: 'Does Not Equal' },
  { value: 'lessThan',           label: 'Before' },
  { value: 'greaterThan',        label: 'After' },
  { value: 'inRange',            label: 'Between' },
  { value: 'blank',              label: 'Blank' },
  { value: 'notBlank',           label: 'Not Blank' },
]

const NUMBER_COMPARATORS = [
  { value: 'equals',             label: 'Equals' },
  { value: 'notEqual',           label: 'Does Not Equal' },
  { value: 'greaterThan',        label: 'Greater Than' },
  { value: 'greaterThanOrEqual', label: 'Greater Than Or Equal' },
  { value: 'lessThan',           label: 'Less Than' },
  { value: 'lessThanOrEqual',    label: 'Less Than Or Equal' },
  { value: 'inRange',            label: 'Between' },
  { value: 'blank',              label: 'Blank' },
  { value: 'notBlank',           label: 'Not Blank' },
]

const COMPARATORS: Record<string, { value: string; label: string }[]> = {
  agTextColumnFilter:   TEXT_COMPARATORS,
  agDateColumnFilter:   DATE_COMPARATORS,
  agNumberColumnFilter: NUMBER_COMPARATORS,
}

const DEFAULT_COMPARATOR: Record<string, string> = {
  agTextColumnFilter:   'contains',
  agDateColumnFilter:   'equals',
  agNumberColumnFilter: 'equals',
}

function getDateLabel(m: Record<string, unknown>, type: string, headerName: string): string {
  const from = (m.dateFrom as string | null)?.slice(0, 10) ?? ''
  const to   = (m.dateTo   as string | null)?.slice(0, 10) ?? ''
  if (type === 'inRange')     return `${from} – ${to}`
  if (type === 'lessThan')    return `Before ${from}`
  if (type === 'greaterThan') return `After ${from}`
  if (type === 'notEqual')    return `≠ ${from}`
  return from || headerName
}

function getNumberLabel(m: Record<string, unknown>, type: string, headerName: string): string {
  const filter   = m.filter
  const filterTo = m.filterTo
  if (type === 'inRange')            return `${filter} – ${filterTo}`
  if (type === 'greaterThan')        return `> ${filter}`
  if (type === 'greaterThanOrEqual') return `≥ ${filter}`
  if (type === 'lessThan')           return `< ${filter}`
  if (type === 'lessThanOrEqual')    return `≤ ${filter}`
  if (type === 'notEqual')           return `≠ ${filter}`
  return String(filter ?? headerName)
}

function getLabel(model: unknown, filterType: string, headerName: string): string {
  if (!model) return headerName
  const m = model as Record<string, unknown>
  const type = m.type as string

  if (type === 'blank')    return 'Blank'
  if (type === 'notBlank') return 'Not Blank'

  if (filterType === 'agTextColumnFilter')   return (m.filter as string) || headerName
  if (filterType === 'agDateColumnFilter')   return getDateLabel(m, type, headerName)
  if (filterType === 'agNumberColumnFilter') return getNumberLabel(m, type, headerName)
  return headerName
}

function buildTextModel(comparator: string, text: string): unknown {
  if (comparator === 'blank' || comparator === 'notBlank') {
    return { filterType: 'text', type: comparator }
  }
  if (!text.trim()) return null
  return { filterType: 'text', type: comparator, filter: text }
}

function buildDateModel(comparator: string, from: string, to: string): unknown {
  if (comparator === 'blank' || comparator === 'notBlank') {
    return { filterType: 'date', type: comparator, dateFrom: null, dateTo: null }
  }
  if (comparator === 'inRange') {
    if (!from && !to) return null
    return { filterType: 'date', type: 'inRange', dateFrom: from || null, dateTo: to || null }
  }
  if (!from) return null
  return { filterType: 'date', type: comparator, dateFrom: from, dateTo: null }
}

function buildNumberModel(comparator: string, from: string, to: string): unknown {
  if (comparator === 'blank' || comparator === 'notBlank') {
    return { filterType: 'number', type: comparator, filter: null, filterTo: null }
  }
  if (comparator === 'inRange') {
    const min = from !== '' ? Number(from) : null
    const max = to   !== '' ? Number(to)   : null
    if (min === null && max === null) return null
    return { filterType: 'number', type: 'inRange', filter: min, filterTo: max }
  }
  if (from === '') return null
  return { filterType: 'number', type: comparator, filter: Number(from), filterTo: null }
}

function buildModel(
  comparator: string,
  from: string,
  to: string,
  text: string,
  filterType: string,
): unknown {
  if (filterType === 'agTextColumnFilter')   return buildTextModel(comparator, text)
  if (filterType === 'agDateColumnFilter')   return buildDateModel(comparator, from, to)
  if (filterType === 'agNumberColumnFilter') return buildNumberModel(comparator, from, to)
  return null
}

function seedFromModel(
  model: unknown,
  filterType: string,
): { comparator: string; from: string; to: string; text: string } {
  const defaultComp = DEFAULT_COMPARATOR[filterType] ?? 'equals'
  if (!model) return { comparator: defaultComp, from: '', to: '', text: '' }
  const m = model as Record<string, unknown>
  const type = m.type as string

  if (filterType === 'agTextColumnFilter') {
    return { comparator: type, from: '', to: '', text: (m.filter as string) ?? '' }
  }
  if (filterType === 'agDateColumnFilter') {
    return {
      comparator: type,
      from: (m.dateFrom as string | null)?.slice(0, 10) ?? '',
      to:   (m.dateTo   as string | null)?.slice(0, 10) ?? '',
      text: '',
    }
  }
  if (filterType === 'agNumberColumnFilter') {
    return {
      comparator: type,
      from: m.filter   != null ? String(m.filter)   : '',
      to:   m.filterTo != null ? String(m.filterTo) : '',
      text: '',
    }
  }
  return { comparator: defaultComp, from: '', to: '', text: '' }
}

export function InputFloatingFilter(props: CustomFloatingFilterProps) {
  const colDef = props.column.getColDef()
  const filterType = colDef.filter as string
  const defaultComparator = DEFAULT_COMPARATOR[filterType] ?? 'equals'

  const [isOpen, setIsOpen]             = useState(false)
  const [dropdownStyle, setDropdownStyle] = useState<React.CSSProperties>({})
  const [comparator, setComparator]     = useState(defaultComparator)
  const [fromValue, setFromValue]       = useState('')
  const [toValue, setToValue]           = useState('')
  const [textValue, setTextValue]       = useState('')

  const triggerRef   = useRef<HTMLButtonElement>(null)
  const dropdownRef  = useRef<HTMLDivElement>(null)
  const firstInputRef = useRef<HTMLInputElement>(null)

  const isActive   = props.model !== null
  const label      = getLabel(props.model, filterType, colDef.headerName ?? '')
  const needsInput = comparator !== 'blank' && comparator !== 'notBlank'
  const isRange    = comparator === 'inRange'
  const inputType  = filterType === 'agDateColumnFilter'   ? 'date'
                   : filterType === 'agNumberColumnFilter' ? 'number'
                   : 'text'

  function open() {
    const seeded = seedFromModel(props.model, filterType)
    setComparator(seeded.comparator)
    setFromValue(seeded.from)
    setToValue(seeded.to)
    setTextValue(seeded.text)

    if (triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect()
      setDropdownStyle({
        top: rect.bottom + 4,
        left: rect.left,
        minWidth: Math.max(rect.width, 220),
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

  useEffect(() => {
    if (isOpen) {
      requestAnimationFrame(() => firstInputRef.current?.focus())
    }
  }, [isOpen])

  const handleComparatorChange = (newComparator: string) => {
    setComparator(newComparator)
    props.onModelChange(buildModel(newComparator, fromValue, toValue, textValue, filterType))
  }

  const handleFromChange = (val: string) => {
    if (filterType === 'agTextColumnFilter') {
      setTextValue(val)
      props.onModelChange(buildModel(comparator, '', '', val, filterType))
    } else {
      setFromValue(val)
      props.onModelChange(buildModel(comparator, val, toValue, '', filterType))
    }
  }

  const handleToChange = (val: string) => {
    setToValue(val)
    props.onModelChange(buildModel(comparator, fromValue, val, '', filterType))
  }

  const handleClear = () => {
    setComparator(defaultComparator)
    setFromValue('')
    setToValue('')
    setTextValue('')
    props.onModelChange(null)
  }

  const currentValue = filterType === 'agTextColumnFilter' ? textValue : fromValue
  const fromLabel    = filterType === 'agDateColumnFilter' ? 'From' : 'Min'
  const toLabel      = filterType === 'agDateColumnFilter' ? 'To'   : 'Max'

  return (
    <div className="input-floating-filter">
      <button
        ref={triggerRef}
        onClick={() => (isOpen ? setIsOpen(false) : open())}
        className={cn(
          'input-floating-filter__button',
          isActive && 'input-floating-filter__button--active',
        )}
        aria-label="Open filter"
      >
        <span className="input-floating-filter__button__label">{label}</span>
        <Filter />
      </button>

      {isOpen && createPortal(
        <div
          ref={dropdownRef}
          className="input-floating-filter__dropdown animate-in slide-in-from-top"
          style={{ position: 'fixed', ...dropdownStyle }}
        >
          <div className="input-floating-filter__body">
            <div className="input-floating-filter__field">
              <div className="input-floating-filter__input-wrap">
                <select
                  value={comparator}
                  onChange={e => handleComparatorChange(e.target.value)}
                >
                  {(COMPARATORS[filterType] ?? []).map(opt => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </div>
            </div>

            {needsInput && (
              <>
                <div className="input-floating-filter__field">
                  {isRange && <label>{fromLabel}</label>}
                  <div className="input-floating-filter__input-wrap">
                    <input
                      ref={firstInputRef}
                      type={inputType}
                      placeholder={inputType === 'text' ? 'Filter text…' : inputType === 'number' ? '0' : undefined}
                      value={currentValue}
                      onChange={e => handleFromChange(e.target.value)}
                    />
                  </div>
                </div>

                {isRange && (
                  <div className="input-floating-filter__field">
                    <label>{toLabel}</label>
                    <div className="input-floating-filter__input-wrap">
                      <input
                        type={inputType}
                        placeholder={inputType === 'number' ? 'Any' : undefined}
                        value={toValue}
                        onChange={e => handleToChange(e.target.value)}
                      />
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

          <div className="input-floating-filter__divider" />

          <div className="input-floating-filter__footer">
            <button
              className="input-floating-filter__clear"
              onClick={handleClear}
              disabled={!isActive}
            >
              Clear Filter
            </button>
          </div>
        </div>,
        document.body,
      )}
    </div>
  )
}
