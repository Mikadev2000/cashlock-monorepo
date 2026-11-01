import { useMemo } from 'react'
import { AgGridReact } from 'ag-grid-react'
import { AllCommunityModule, ModuleRegistry, themeQuartz, type ColDef, type CellStyle } from 'ag-grid-community'
import { format, startOfMonth, endOfMonth, getYear, getMonth } from 'date-fns'
import { useInsights, useTopGroups, type GroupBy, type GroupSum } from '@/api/analytics'
import { useCategoryIconMap, withIcon } from '@/api/reference'
import { useCurrency } from '@/context/CurrencyContext'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/Card/Card'
import './TopCategoriesTable.scss'

ModuleRegistry.registerModules([AllCommunityModule])

const agTheme = themeQuartz.withParams({
  backgroundColor: 'transparent',
  foregroundColor: '#1c1c1c',
  headerTextColor: '#4e4e4e',
  borderColor: 'rgba(0, 0, 0, 0.12)',
  headerBackgroundColor: 'transparent',
  rowHoverColor: 'oklch(0.97 0 0)',
  accentColor: 'oklch(0.43 0.12 142)',
  chromeBackgroundColor: 'transparent',
  oddRowBackgroundColor: 'var(--cl-colour-base-gray-a2)',
  fontFamily: 'Inter Variable, Inter, sans-serif',
  fontSize: 12,
  rowHeight: 34,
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

const FIELD_TO_GROUPBY: Record<string, GroupBy> = {
  categoryName: 'category',
  subcategoryName: 'subcategory',
  brandName: 'brand',
}

interface TopCategoriesTableProps {
  title: string
  groupByField: 'categoryName' | 'subcategoryName' | 'brandName'
  columnLabel: string
  barColor: string
  accountId?: string | null
  year?: number
  month?: number // 1-indexed
  allTime?: boolean
}

export function TopCategoriesTable({ title, groupByField, columnLabel, barColor, accountId, year, month, allTime }: TopCategoriesTableProps) {
  const { currencySymbol } = useCurrency()
  const { catIconMap, subIconMap } = useCategoryIconMap()

  const today = useMemo(() => new Date(), [])
  const resolvedYear  = year  ?? getYear(today)
  const resolvedMonth = month ?? (getMonth(today) + 1)
  const selectedDate  = useMemo(
    () => new Date(resolvedYear, resolvedMonth - 1, 1),
    [resolvedYear, resolvedMonth],
  )
  const monthLabel = allTime ? 'All time' : format(selectedDate, 'MMMM yyyy')
  const monthStart = format(startOfMonth(selectedDate), 'yyyy-MM-dd')
  const monthEnd   = format(endOfMonth(selectedDate),   'yyyy-MM-dd')

  const { data: insightsData, isLoading: isInsightsLoading } = useInsights({ accountId }, { enabled: allTime })
  const { data: monthGroups, isLoading: isMonthLoading } = useTopGroups(
    monthStart, monthEnd, FIELD_TO_GROUPBY[groupByField], { accountId, limit: MAX_ROWS },
    { enabled: !allTime },
  )

  const groups: GroupSum[] | undefined = allTime
    ? (groupByField === 'brandName' ? insightsData?.topBrands : insightsData?.topCategories)
    : monthGroups
  const isLoading = allTime ? isInsightsLoading : isMonthLoading

  const rows = useMemo<CategoryRow[]>(() => {
    if (!groups || groups.length === 0) return []
    const grandTotal = groups.reduce((s, g) => s + g.total, 0)
    const maxTotal = groups[0]?.total ?? 0
    const iconMap = groupByField === 'categoryName' ? catIconMap : groupByField === 'subcategoryName' ? subIconMap : null
    return groups.map((g, i) => ({
      rank: i + 1,
      name: g.name ? (iconMap ? withIcon(iconMap.get(g.name), g.name) : g.name) : 'Uncategorised',
      total: g.total,
      percentage: grandTotal > 0 ? (g.total / grandTotal) * 100 : 0,
      maxTotal,
    }))
  }, [groups, groupByField, catIconMap, subIconMap])

  const columnDefs = useMemo<ColDef<CategoryRow>[]>(
    () => [
      {
        field: 'rank',
        headerName: '#',
        width: 42,
        cellStyle: { color: 'var(--cl-colour-text-muted)' } as CellStyle,
      },
      {
        field: 'name',
        headerName: columnLabel,
        flex: 1,
        minWidth: 130,
        cellRenderer: CategoryBarCell,
        cellRendererParams: { barColor },
      },
      {
        field: 'total',
        headerName: `${currencySymbol} Total`,
        width: 100,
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
          <div className="top-categories-table__empty">{allTime ? 'No spending recorded' : 'No spending this month'}</div>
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
