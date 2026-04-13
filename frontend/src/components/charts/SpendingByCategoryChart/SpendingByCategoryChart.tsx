import { useMemo } from 'react'
import { AgCharts } from 'ag-charts-react'
import type { AgChartOptions } from 'ag-charts-community'
import { format, startOfMonth, endOfMonth } from 'date-fns'
import { useTransactions } from '@/api/transactions'
import { useCurrency } from '@/context/CurrencyContext'
import { useTheme } from '@/context/ThemeContext'
import { MOCK_TRANSACTIONS } from '@/data/mockTransactions'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/Card/Card'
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

export function SpendingByCategoryChart() {
  const { data: apiTransactions, isLoading } = useTransactions()
  const { currencySymbol } = useCurrency()
  const { theme } = useTheme()

  const isMock = !isLoading && !apiTransactions?.length
  const transactions = isMock ? MOCK_TRANSACTIONS : (apiTransactions ?? [])

  const today = useMemo(() => new Date(), [])

  const slices = useMemo<Slice[]>(() => {
    const monthStart = format(startOfMonth(today), 'yyyy-MM-dd')
    const monthEnd   = format(endOfMonth(today),   'yyyy-MM-dd')

    const totals: Record<string, number> = {}
    transactions
      .filter(t => t.type === 'DEBIT' && t.date >= monthStart && t.date <= monthEnd)
      .forEach(t => {
        const key = t.categoryName ?? 'Uncategorised'
        totals[key] = (totals[key] ?? 0) + t.amount
      })

    const sorted = Object.entries(totals).sort((a, b) => b[1] - a[1])
    const grandTotal = sorted.reduce((s, [, v]) => s + v, 0)

    if (sorted.length === 0) return []

    const top = sorted.slice(0, MAX_SLICES)
    const rest = sorted.slice(MAX_SLICES)

    const result: [string, number][] = rest.length > 0
      ? [...top, ['Other', rest.reduce((s, [, v]) => s + v, 0)]]
      : top

    return result.map(([name, value]) => ({
      name,
      value,
      percentage: grandTotal > 0 ? (value / grandTotal) * 100 : 0,
    }))
  }, [transactions, today])

  const monthTotal = slices.reduce((s, d) => s + d.value, 0)
  const monthLabel = format(today, 'MMMM yyyy')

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
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="spending-by-category-chart__skeleton" />
        ) : slices.length === 0 ? (
          <div className="spending-by-category-chart__empty">No spending this month</div>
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
