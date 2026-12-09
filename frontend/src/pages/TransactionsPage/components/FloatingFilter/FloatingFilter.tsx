import type { CustomFloatingFilterProps } from 'ag-grid-react'
import { Filter } from 'lucide-react'
import { cn } from '@/lib/utils'
import './FloatingFilter.scss'

type TextModel = { type: string; filter: string } | null
type NumberModel = { type: string; filter: number } | null
type DateModel = { type: string; dateFrom: string; dateTo: string | null; filterType: string } | null

function getDisplayValue(model: unknown, filterType: string): string {
  if (!model) return ''
  if (filterType === 'agNumberColumnFilter') return String((model as NumberModel)?.filter ?? '')
  if (filterType === 'agDateColumnFilter') return (model as DateModel)?.dateFrom?.slice(0, 10) ?? ''
  return (model as TextModel)?.filter ?? ''
}

export function FloatingFilter(props: CustomFloatingFilterProps) {
  const colDef = props.column.getColDef()
  const filterType = colDef.filter as string
  const activeValue = getDisplayValue(props.model, filterType)
  const isActive = !!activeValue

  return (
    <div className="floating-filter">
      <button
        onClick={() => props.showParentFilter()}
        className={cn(
          'floating-filter__button',
          isActive && 'floating-filter__button--active',
        )}
        aria-label="Open filter"
      >
        <span className="floating-filter__button__label">
          {isActive ? activeValue : (colDef.headerName ?? '')}
        </span>
        <Filter />
      </button>
    </div>
  )
}
