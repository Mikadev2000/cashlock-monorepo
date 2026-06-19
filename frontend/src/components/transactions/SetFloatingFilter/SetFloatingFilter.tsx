import { useState, useRef, useEffect, useCallback } from 'react'
import { createPortal } from 'react-dom'
import type { CustomFloatingFilterProps } from 'ag-grid-react'
import { Filter, Search, Check } from 'lucide-react'
import { cn } from '@/lib/utils'
import './SetFloatingFilter.scss'

type SetModel = { values: string[] } | null

export function SetFloatingFilter(props: CustomFloatingFilterProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [allValues, setAllValues] = useState<string[]>([])
  const [dropdownStyle, setDropdownStyle] = useState<React.CSSProperties>({})
  const triggerRef = useRef<HTMLButtonElement>(null)
  const dropdownRef = useRef<HTMLDivElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)

  const model = props.model as SetModel
  const colDef = props.column.getColDef()
  const isActive = model !== null
  const selectedSet = model ? new Set(model.values) : null

  const getLabel = () => {
    if (!isActive) return colDef.headerName ?? ''
    const vals = Array.from(selectedSet!)
    if (vals.length === 1) return vals[0]
    return `${vals.length} selected`
  }

  const open = useCallback(() => {
    const field = props.column.getColId()
    const vals = new Set<string>()
    props.api.forEachNodeAfterFilter(node => {
      const v = (node.data as Record<string, string | null> | undefined)?.[field]
      if (v) vals.add(v)
    })
    setAllValues(Array.from(vals).sort((a, b) => a.localeCompare(b)))

    if (triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect()
      setDropdownStyle({
        top: rect.bottom + 4,
        left: rect.left,
        minWidth: Math.max(rect.width, 220),
      })
    }

    setSearch('')
    setIsOpen(true)
  }, [props.api, props.column])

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
      requestAnimationFrame(() => searchRef.current?.focus())
    }
  }, [isOpen])

  const filteredValues = allValues.filter(v =>
    v.toLowerCase().includes(search.toLowerCase()),
  )

  const isChecked = (value: string) => selectedSet === null || selectedSet.has(value)
  const allChecked = selectedSet === null || selectedSet.size >= allValues.length

  const toggle = (value: string) => {
    const current = selectedSet ?? new Set(allValues)
    const next = new Set(current)
    if (next.has(value)) {
      next.delete(value)
    } else {
      next.add(value)
    }
    if (next.size >= allValues.length) {
      props.onModelChange(null)
    } else {
      props.onModelChange({ values: Array.from(next) })
    }
  }

  return (
    <div className="set-floating-filter">
      <button
        ref={triggerRef}
        onClick={() => (isOpen ? setIsOpen(false) : open())}
        className={cn(
          'set-floating-filter__button',
          isActive && 'set-floating-filter__button--active',
        )}
        aria-label="Open filter"
      >
        <span className="set-floating-filter__button__label">{getLabel()}</span>
        <Filter />
      </button>

      {isOpen && createPortal(
        <div
          ref={dropdownRef}
          className="set-floating-filter__dropdown animate-in slide-in-from-top"
          style={{ position: 'fixed', ...dropdownStyle }}
        >
          <div className="set-floating-filter__search">
            <Search />
            <input
              ref={searchRef}
              type="text"
              placeholder="Search"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <div className="set-floating-filter__divider" />
          <div className="set-floating-filter__list">
            {!search && (
              <button
                className={cn(
                  'set-floating-filter__item',
                  allChecked && 'set-floating-filter__item--checked',
                )}
                onClick={() => props.onModelChange(allChecked ? { values: [] } : null)}
              >
                <span className="set-floating-filter__item__checkbox">
                  {allChecked && <Check />}
                </span>
                <span className="set-floating-filter__item__label set-floating-filter__item__label--select-all">
                  Select All
                </span>
              </button>
            )}
            {filteredValues.map(value => (
              <button
                key={value}
                className={cn(
                  'set-floating-filter__item',
                  isChecked(value) && 'set-floating-filter__item--checked',
                )}
                onClick={() => toggle(value)}
              >
                <span className="set-floating-filter__item__checkbox">
                  {isChecked(value) && <Check />}
                </span>
                <span className="set-floating-filter__item__label">{value}</span>
              </button>
            ))}
            {filteredValues.length === 0 && (
              <div className="set-floating-filter__empty">No results</div>
            )}
          </div>
          <div className="set-floating-filter__divider" />
          <div className="set-floating-filter__footer">
            <button
              className="set-floating-filter__clear"
              onClick={() => props.onModelChange(null)}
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
