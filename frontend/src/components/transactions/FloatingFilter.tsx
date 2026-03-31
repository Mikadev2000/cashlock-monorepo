import type { CustomFloatingFilterProps } from 'ag-grid-react'
import { Filter } from 'lucide-react'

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
    <div className="flex items-center w-full h-full py-[5px]">
      <button
        onClick={() => props.showParentFilter()}
        className={`flex items-center gap-1.5 w-full h-full rounded-md px-2 text-[11px] transition-colors
          ${isActive
            ? 'bg-accent/20 text-accent font-medium'
            : 'bg-black/5 text-foreground/40 hover:bg-black/10 hover:text-foreground/60'
          }`}
        aria-label="Open filter"
      >
        <span className="truncate">{isActive ? activeValue : (colDef.headerName ?? '')}</span>
        <Filter className="h-3 w-3 shrink-0 ml-auto" />
      </button>
    </div>
  )
}
