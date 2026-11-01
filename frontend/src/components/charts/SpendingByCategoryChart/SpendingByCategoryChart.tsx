import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router'
import { useQueryClient } from '@tanstack/react-query'
import { AgCharts } from 'ag-charts-react'
import type { AgChartOptions } from 'ag-charts-community'
import { format, startOfMonth, endOfMonth, addMonths } from 'date-fns'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { spendingByCategoryOptions, useSpendingByCategory } from '@/api/analytics'
import { useCategoryIconMap, withIcon } from '@/api/reference'
import { useCurrency } from '@/context/CurrencyContext'
import { useTheme } from '@/context/ThemeContext'
import { Card, CardHeader, CardTitle, CardDescription, CardAction, CardContent } from '@/components/ui/Card/Card'
import { Button } from '@/components/ui/Button/Button'
import './SpendingByCategoryChart.scss'

const SLICE_COLOUR_TOKENS = [
  '--cl-colour-chart-categorical-default-01',
  '--cl-colour-chart-categorical-default-02',
  '--cl-colour-chart-categorical-default-03',
  '--cl-colour-chart-categorical-default-04',
  '--cl-colour-chart-categorical-default-05',
  '--cl-colour-chart-categorical-default-06',
  '--cl-colour-chart-categorical-default-07',
]

const MAX_SLICES = 6

interface Slice {
  name: string
  rawName: string
  value: number
  percentage: number
}

const css = (token: string): string => {
  const style = getComputedStyle(document.documentElement)
  let value = style.getPropertyValue(token).trim()
  const match = value.match(/^var\((--[\w-]+)\)$/)
  if (match) value = style.getPropertyValue(match[1]).trim()
  return value
}

interface SpendingByCategoryChartProps {
  accountId?: string | null
}

export function SpendingByCategoryChart({ accountId }: SpendingByCategoryChartProps = {}) {
  const { currencySymbol } = useCurrency()
  const { theme } = useTheme()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [monthOffset, setMonthOffset] = useState(0)

  const today = useMemo(() => new Date(), [])
  const anchor = useMemo(() => addMonths(today, monthOffset), [today, monthOffset])
  const monthStartKey = format(startOfMonth(anchor), 'yyyy-MM-dd')
  const monthEndKey   = format(endOfMonth(anchor),   'yyyy-MM-dd')

  const { data: groupSums, isLoading } = useSpendingByCategory(monthStartKey, monthEndKey, { accountId })
  const { catIconMap } = useCategoryIconMap()

  // Warm the previous month so stepping back is instant
  useEffect(() => {
    const prev = addMonths(anchor, -1)
    queryClient.prefetchQuery(spendingByCategoryOptions(
      format(startOfMonth(prev), 'yyyy-MM-dd'),
      format(endOfMonth(prev), 'yyyy-MM-dd'),
      { accountId },
    ))
  }, [queryClient, anchor, accountId])

  const slices = useMemo<Slice[]>(() => {
    const rows = (groupSums ?? []).map(g => ({
      name: g.name ? withIcon(catIconMap.get(g.name), g.name) : 'Uncategorised',
      rawName: g.name ?? 'Uncategorised',
      value: g.total,
    }))
    const sorted = [...rows].sort((a, b) => b.value - a.value)
    const grandTotal = sorted.reduce((s, r) => s + r.value, 0)

    if (sorted.length === 0) return []

    const top = sorted.slice(0, MAX_SLICES)
    const rest = sorted.slice(MAX_SLICES)

    const result: { name: string; rawName: string; value: number }[] = rest.length > 0
      ? [...top, { name: 'Other', rawName: 'Other', value: rest.reduce((s, r) => s + r.value, 0) }]
      : top

    return result.map(({ name, rawName, value }) => ({
      name,
      rawName,
      value,
      percentage: grandTotal > 0 ? (value / grandTotal) * 100 : 0,
    }))
  }, [groupSums, catIconMap])

  const monthTotal = slices.reduce((s, d) => s + d.value, 0)
  const monthLabel = format(anchor, 'MMMM yyyy')
  const canGoForward = monthOffset < 0

  const resolvedFills = useMemo(
    () => SLICE_COLOUR_TOKENS.map(css),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [theme],
  )

  const chartOptions = useMemo<AgChartOptions>(() => ({
    data: slices,
    height: 200,
    background: { visible: false },
    series: [
      {
        type: 'donut',
        angleKey: 'value',
        innerRadiusRatio: 0.55,
        sectorSpacing: 2,
        fills: resolvedFills,
        strokes: [],
        calloutLabel: { enabled: false },
        sectorLabel: { enabled: false },
        cursor: 'pointer',
        tooltip: {
          renderer: ({ datum }: { datum: Slice }) => ({
            heading: datum.name,
            data: [{
              label: '',
              value: `${currencySymbol}${datum.value.toFixed(2)} · ${datum.percentage.toFixed(0)}%`,
            }],
          }),
        },
        listeners: {
          seriesNodeClick: ({ datum }: { datum: Slice }) => {
            if (datum.rawName === 'Other' || datum.rawName === 'Uncategorised') return
            navigate(`/transactions?category=${encodeURIComponent(datum.rawName)}&dateFrom=${monthStartKey}&dateTo=${monthEndKey}`)
          },
        },
      },
    ],
    legend: { enabled: false },
  }), [slices, resolvedFills, currencySymbol, navigate, monthStartKey, monthEndKey])

  return (
    <Card>
      <CardHeader>
        <CardTitle>Spending by Category</CardTitle>
        <CardDescription>
          <div className="spending-by-category-chart__title-row">
            <span className="spending-by-category-chart__month-label">{monthLabel}</span>
            <span className="spending-by-category-chart__total">
              {currencySymbol}{monthTotal.toFixed(2)}
            </span>
          </div>
        </CardDescription>
        <CardAction>
          <div className="spending-by-category-chart__nav">
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => setMonthOffset(o => o - 1)}
              aria-label="Previous month"
            >
              <ChevronLeft size={16} />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => setMonthOffset(o => o + 1)}
              disabled={!canGoForward}
              aria-label="Next month"
            >
              <ChevronRight size={16} />
            </Button>
          </div>
        </CardAction>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="spending-by-category-chart__skeleton" />
        ) : slices.length === 0 ? (
          <div className="spending-by-category-chart__empty">No spending for {monthLabel}</div>
        ) : (
          <>
            <AgCharts options={chartOptions} style={{ width: '100%' }} />

            <ul className="spending-by-category-chart__legend">
              {slices.map((slice, i) => {
                const isNavigable = slice.rawName !== 'Other' && slice.rawName !== 'Uncategorised'
                return (
                  <li
                    key={slice.name}
                    className="spending-by-category-chart__legend-item"
                    role={isNavigable ? 'button' : undefined}
                    tabIndex={isNavigable ? 0 : undefined}
                    style={isNavigable ? { cursor: 'pointer' } : undefined}
                    onClick={isNavigable ? () => navigate(`/transactions?category=${encodeURIComponent(slice.rawName)}&dateFrom=${monthStartKey}&dateTo=${monthEndKey}`) : undefined}
                    onKeyDown={isNavigable ? (e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        navigate(`/transactions?category=${encodeURIComponent(slice.rawName)}&dateFrom=${monthStartKey}&dateTo=${monthEndKey}`)
                      }
                    } : undefined}
                  >
                    <span
                      className="spending-by-category-chart__legend-dot"
                      style={{ backgroundColor: resolvedFills[i % resolvedFills.length] }}
                    />
                    <span className="spending-by-category-chart__legend-name">{slice.name}</span>
                    <span className="spending-by-category-chart__legend-value">
                      {currencySymbol}{slice.value.toFixed(2)}
                    </span>
                  </li>
                )
              })}
            </ul>
          </>
        )}
      </CardContent>
    </Card>
  )
}
