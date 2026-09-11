import { useMemo, useEffect, useRef, useState } from 'react'
import { AgCharts } from 'ag-charts-react'
import type { AgChartOptions } from 'ag-charts-community'
import { getYear, getMonth, parseISO } from 'date-fns'
import { useTransactions } from '@/api/transactions'
import { useCurrency } from '@/context/CurrencyContext'
import { useTheme } from '@/context/ThemeContext'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/Card/Card'
import './CategoryTrendChart.scss'

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const FETCH_SIZE = 5000

interface MonthDatum {
  label: string
  total: number
}

const css = (token: string): string => {
  const style = getComputedStyle(document.documentElement)
  let value = style.getPropertyValue(token).trim()
  const match = value.match(/^var\((--[\w-]+)\)$/)
  if (match) value = style.getPropertyValue(match[1]).trim()
  return value
}

interface CategoryTrendChartProps {
  categoryName: string
}

export function CategoryTrendChart({ categoryName }: CategoryTrendChartProps) {
  const { currencySymbol } = useCurrency()
  const { theme } = useTheme()
  const contentRef = useRef<HTMLDivElement>(null)
  const [contentHeight, setContentHeight] = useState(320)

  useEffect(() => {
    const el = contentRef.current
    if (!el) return
    const observer = new ResizeObserver(([entry]) => {
      setContentHeight(entry.contentRect.height)
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const today = useMemo(() => new Date(), [])
  const year = getYear(today)
  const yearStart = `${year}-01-01`
  const yearEnd = `${year}-12-31`

  const { data: transactions, isLoading } = useTransactions({ from: yearStart, to: yearEnd, size: FETCH_SIZE })

  const chartData = useMemo<MonthDatum[]>(() => {
    const totals = Array(12).fill(0) as number[]
    transactions?.forEach(tx => {
      if (tx.type !== 'EXPENSE' || tx.categoryName !== categoryName) return
      totals[getMonth(parseISO(tx.date))] += tx.amount
    })
    return MONTH_NAMES.map((label, i) => ({ label, total: totals[i] }))
  }, [transactions, categoryName])

  const yearTotal = useMemo(
    () => chartData.reduce((s, d) => s + d.total, 0),
    [chartData],
  )

  const chartOptions = useMemo<AgChartOptions>(() => ({
    data: chartData,
    height: contentHeight,
    padding: { top: 8, right: 0, bottom: 0, left: 0 },
    background: { visible: false },
    tooltip: { mode: 'single' },
    theme: {
      overrides: {
        bar: {
          axes: {
            category: {
              label: {
                color: css('--cl-colour-text-light'),
                fontSize: 12,
              },
            },
            number: {
              label: {
                color: css('--cl-colour-text-light'),
              },
              title: {
                color: css('--cl-colour-text-light'),
              },
            },
          },
        },
      },
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } as any,
    series: [
      {
        type: 'bar',
        xKey: 'label',
        yKey: 'total',
        cornerRadius: 4,
        widthRatio: 0.46,
        fill: css('--cl-colour-chart-categorical-default-01'),
        strokeWidth: 0,
        tooltip: {
          renderer: ({ datum }: { datum: MonthDatum }) => ({
            heading: datum.label,
            data: [{ label: '', value: `${currencySymbol}${datum.total.toFixed(2)}` }],
          }),
        },
      },
    ],
    axes: {
      x: {
        type: 'category',
        gridLine: { enabled: false },
        line: { enabled: false },
        tick: { enabled: false },
      },
      y: {
        type: 'number',
        nice: true,
        label: { enabled: false },
        title: {
          enabled: true,
          text: `Spending (${currencySymbol})`,
          color: css('--cl-colour-text-light'),
          fontSize: 11,
        },
        gridLine: {
          style: [{ stroke: css('--cl-colour-border-muted'), lineDash: [] }],
        },
        line: { enabled: false },
      },
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } as any,
    legend: { enabled: false },
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [chartData, currencySymbol, theme, contentHeight])

  return (
    <Card>
      <CardHeader>
        <CardTitle>Spending Trend</CardTitle>
        <CardDescription>
          <div className="category-trend-chart__title-row">
            <span className="category-trend-chart__year-label">{year}</span>
            <span className="category-trend-chart__total">
              -{currencySymbol}{yearTotal.toFixed(2)}
            </span>
          </div>
        </CardDescription>
      </CardHeader>
      <CardContent ref={contentRef} style={{ flex: 1 }}>
        {isLoading ? (
          <div className="category-trend-chart__skeleton" />
        ) : (
          <AgCharts options={chartOptions} style={{ width: '100%' }} />
        )}
      </CardContent>
    </Card>
  )
}
