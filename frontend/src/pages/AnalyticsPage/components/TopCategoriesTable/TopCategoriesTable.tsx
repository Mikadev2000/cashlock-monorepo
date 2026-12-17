import { useMemo } from 'react'
import { AgGridReact } from 'ag-grid-react'
import { AllCommunityModule, ModuleRegistry, type ColDef, type CellStyle } from 'ag-grid-community'
import { useInsights, useTopGroups, type GroupBy, type GroupSum } from '@/api/analytics'
import { useCategoryIconMap, withIcon } from '@/api/reference'
import { useCurrency } from '@/context/CurrencyContext'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/Card/Card'
import { agTheme } from '@/lib/agTheme'
import { usePayPeriod } from '@/hooks/usePayPeriod'
import { formatPeriodLabel, periodRange } from '@/lib/periods'
import './TopCategoriesTable.scss'

ModuleRegistry.registerModules([AllCommunityModule])

const tableTheme = agTheme.withParams({
  backgroundColor: 'transparent',
  headerBackgroundColor: 'transparent',
  chromeBackgroundColor: 'transparent',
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

  const { startDay, current } = usePayPeriod()
  const period = { year: year ?? current.year, month: month ?? current.month }
  const monthLabel = allTime ? 'All time' : formatPeriodLabel(period, startDay)
  const { from: monthStart, to: monthEnd } = periodRange(period, startDay)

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
            theme={tableTheme}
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
