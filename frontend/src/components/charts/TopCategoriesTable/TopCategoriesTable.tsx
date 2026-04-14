import { useMemo } from 'react'
import { AgGridReact } from 'ag-grid-react'
import { AllCommunityModule, ModuleRegistry, themeQuartz, type ColDef, type CellStyle } from 'ag-grid-community'
import { format, startOfMonth, endOfMonth } from 'date-fns'
import { useTransactions } from '@/api/transactions'
import { useCurrency } from '@/context/CurrencyContext'
import { MOCK_TRANSACTIONS } from '@/data/mockTransactions'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/Card/Card'
import './TopCategoriesTable.scss'

ModuleRegistry.registerModules([AllCommunityModule])

const agTheme = themeQuartz.withParams({
  backgroundColor: 'transparent',
  foregroundColor: '#1c1c1c',
  headerTextColor: '#4e4e4e',
  borderColor: 'rgba(0, 0, 0, 0.12)',
  headerBackgroundColor: 'transparent',
  rowHoverColor: 'oklch(0.91 0.04 140)',
  accentColor: 'oklch(0.43 0.12 142)',
  chromeBackgroundColor: 'transparent',
  oddRowBackgroundColor: 'var(--cl-colour-base-gray-a2)',
  fontFamily: 'Inter Variable, Inter, sans-serif',
  fontSize: 12,
  rowHeight: 44,
  headerHeight: 36,
})

const MAX_ROWS = 10

interface CategoryRow {
  rank: number
  name: string
  total: number
  percentage: number
  maxTotal: number
}

function CategoryBarCell(props: { data: CategoryRow; barColor: string }) {
  const barWidth = props.data.maxTotal > 0 ? (props.data.total / props.data.maxTotal) * 100 : 0
  return (
    <div className="top-categories-table__category-cell">
      <span className="top-categories-table__category-name">{props.data.name}</span>
      <div className="top-categories-table__bar-track">
        <div
          className="top-categories-table__bar-fill"
          style={{ width: `${barWidth}%`, background: `var(${props.barColor})` }}
        />
      </div>
    </div>
  )
}

interface TopCategoriesTableProps {
  title: string
  groupByField: 'categoryName' | 'subcategoryName' | 'brandName'
  columnLabel: string
  barColor: string
}

export function TopCategoriesTable({ title, groupByField, columnLabel, barColor }: TopCategoriesTableProps) {
  const { data: apiTransactions, isLoading } = useTransactions()
  const { currencySymbol } = useCurrency()

  const transactions = useMemo(
    () => (!isLoading && !apiTransactions?.length ? MOCK_TRANSACTIONS : (apiTransactions ?? [])),
    [isLoading, apiTransactions],
  )

  const today = useMemo(() => new Date(), [])
  const monthLabel = format(today, 'MMMM yyyy')

  const rows = useMemo<CategoryRow[]>(() => {
    const monthStart = format(startOfMonth(today), 'yyyy-MM-dd')
    const monthEnd   = format(endOfMonth(today),   'yyyy-MM-dd')

    const totals: Record<string, number> = {}
    transactions
      .filter(t => t.type === 'DEBIT' && t.date >= monthStart && t.date <= monthEnd)
      .forEach(t => {
        const key = t[groupByField] ?? 'Uncategorised'
        totals[key] = (totals[key] ?? 0) + t.amount
      })

    const sorted = Object.entries(totals).sort((a, b) => b[1] - a[1])
    const grandTotal = sorted.reduce((s, [, v]) => s + v, 0)
    const top = sorted.slice(0, MAX_ROWS)
    const maxTotal = top[0]?.[1] ?? 0

    return top.map(([name, total], i) => ({
      rank: i + 1,
      name,
      total,
      percentage: grandTotal > 0 ? (total / grandTotal) * 100 : 0,
      maxTotal,
    }))
  }, [transactions, today, groupByField])

  const columnDefs = useMemo<ColDef<CategoryRow>[]>(
    () => [
      {
        field: 'rank',
        headerName: '#',
        width: 48,
        cellStyle: { color: 'var(--cl-colour-text-muted)' } as CellStyle,
      },
      {
        field: 'name',
        headerName: columnLabel,
        flex: 1,
        minWidth: 120,
        cellRenderer: CategoryBarCell,
        cellRendererParams: { barColor },
      },
      {
        field: 'total',
        headerName: `${currencySymbol} Total`,
        width: 110,
        type: 'numericColumn',
        cellStyle: { textAlign: 'left' } as CellStyle,
        headerClass: 'ag-left-aligned-header',
        valueFormatter: ({ value }) => `${currencySymbol}${(value as number).toFixed(2)}`,
      },
      {
        field: 'percentage',
        headerName: '% of total',
        width: 90,
        type: 'numericColumn',
        cellStyle: { textAlign: 'left', color: 'var(--cl-colour-text-muted)' } as CellStyle,
        headerClass: 'ag-left-aligned-header',
        valueFormatter: ({ value }) => `${(value as number).toFixed(1)}%`,
      },
    ],
    [currencySymbol, columnLabel, barColor],
  )

  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{monthLabel}</CardDescription>
      </CardHeader>
      <CardContent className="top-categories-table__content">
        {isLoading ? (
          <div className="top-categories-table__skeleton" />
        ) : rows.length === 0 ? (
          <div className="top-categories-table__empty">No spending this month</div>
        ) : (
          <AgGridReact
            rowData={rows}
            columnDefs={columnDefs}
            theme={agTheme}
            domLayout="autoHeight"
            defaultColDef={{
              sortable: false,
              resizable: false,
              filter: false,
              suppressFloatingFilterButton: true,
              suppressHeaderFilterButton: true,
            }}
            suppressMovableColumns
            suppressCellFocus
          />
        )}
      </CardContent>
    </Card>
  )
}
