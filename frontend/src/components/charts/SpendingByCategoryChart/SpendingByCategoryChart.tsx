import { useMemo, useState } from 'react'
import { AgCharts } from 'ag-charts-react'
import type { AgChartOptions } from 'ag-charts-community'
import { format, startOfMonth, endOfMonth, addMonths } from 'date-fns'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useSpendingByCategory } from '@/api/analytics'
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
  cardId?: string | null
}

export function SpendingByCategoryChart({ cardId }: SpendingByCategoryChartProps = {}) {
  const { currencySymbol } = useCurrency()
  const { theme } = useTheme()
  const [monthOffset, setMonthOffset] = useState(0)

  const today = useMemo(() => new Date(), [])
  const anchor = useMemo(() => addMonths(today, monthOffset), [today, monthOffset])
  const monthStartKey = format(startOfMonth(anchor), 'yyyy-MM-dd')
  const monthEndKey   = format(endOfMonth(anchor),   'yyyy-MM-dd')

  const { data: groupSums, isLoading } = useSpendingByCategory(monthStartKey, monthEndKey, { cardId })
  const { catIconMap } = useCategoryIconMap()

  const slices = useMemo<Slice[]>(() => {
    const rows = (groupSums ?? []).map(g => ({
      name: g.name ? withIcon(catIconMap.get(g.name), g.name) : 'Uncategorised',
      value: g.total,
    }))
    const sorted = [...rows].sort((a, b) => b.value - a.value)
    const grandTotal = sorted.reduce((s, r) => s + r.value, 0)

    if (sorted.length === 0) return []

    const top = sorted.slice(0, MAX_SLICES)
    const rest = sorted.slice(MAX_SLICES)

    const result: { name: string; value: number }[] = rest.length > 0
      ? [...top, { name: 'Other', value: rest.reduce((s, r) => s + r.value, 0) }]
      : top

    return result.map(({ name, value }) => ({
      name,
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
        tooltip: {
          renderer: ({ datum }: { datum: Slice }) => ({
            heading: datum.name,
            data: [{
              label: '',
              value: `${currencySymbol}${datum.value.toFixed(2)} · ${datum.percentage.toFixed(0)}%`,
            }],
          }),
        },
      },
    ],
    legend: { enabled: false },
  }), [slices, resolvedFills, currencySymbol])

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
              {slices.map((slice, i) => (
                <li key={slice.name} className="spending-by-category-chart__legend-item">
                  <span
                    className="spending-by-category-chart__legend-dot"
                    style={{ backgroundColor: resolvedFills[i % resolvedFills.length] }}
                  />
                  <span className="spending-by-category-chart__legend-name">{slice.name}</span>
                  <span className="spending-by-category-chart__legend-value">
                    {currencySymbol}{slice.value.toFixed(2)}
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}
      </CardContent>
    </Card>
  )
}
