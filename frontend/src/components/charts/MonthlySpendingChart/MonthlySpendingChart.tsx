import { useMemo, useEffect, useRef, useState } from 'react'
import { AgCharts } from 'ag-charts-react'
import type { AgChartOptions } from 'ag-charts-community'
import { getYear, getMonth, parseISO } from 'date-fns'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useSpendingByDay } from '@/api/analytics'
import { useCurrency } from '@/context/CurrencyContext'
import { useTheme } from '@/context/ThemeContext'
import { Card, CardHeader, CardTitle, CardDescription, CardAction, CardContent } from '@/components/ui/Card/Card'
import { Button } from '@/components/ui/Button/Button'
import './MonthlySpendingChart.scss'

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

interface MonthDatum {
  month: number // 1-indexed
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

interface MonthlySpendingChartProps {
  accountId?: string | null
  year: number
  selectedMonth: number // 1-indexed
  onSelectPeriod: (period: { year: number; month: number }) => void
}

export function MonthlySpendingChart({ accountId, year, selectedMonth, onSelectPeriod }: MonthlySpendingChartProps) {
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
  const currentYear = getYear(today)
  const canGoForward = year < currentYear

  const yearStart = `${year}-01-01`
  const yearEnd = `${year}-12-31`

  const { data: daySums, isLoading } = useSpendingByDay(yearStart, yearEnd, { accountId })

  const chartData = useMemo<MonthDatum[]>(() => {
    const totals = Array(12).fill(0) as number[]
    daySums?.forEach(d => {
      const month = getMonth(parseISO(d.date))
      totals[month] += d.total
    })
    return MONTH_NAMES.map((label, i) => ({ month: i + 1, label, total: totals[i] }))
  }, [daySums])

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
              label: { color: css('--cl-colour-text-light') },
              title: { color: css('--cl-colour-text-light') },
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
        strokeWidth: 0,
        cursor: 'pointer',
        itemStyler: ({ datum }: { datum: MonthDatum }) => ({
          fill: datum.month === selectedMonth
            ? css('--cl-colour-chart-categorical-default-01')
            : css('--cl-colour-surface-secondary'),
        }),
        tooltip: {
          renderer: ({ datum }: { datum: MonthDatum }) => ({
            heading: datum.label,
            data: [{ label: '', value: `${currencySymbol}${datum.total.toFixed(2)}` }],
          }),
        },
        listeners: {
          seriesNodeClick: ({ datum }: { datum: MonthDatum }) => {
            onSelectPeriod({ year, month: datum.month })
          },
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
  }), [chartData, currencySymbol, theme, contentHeight, selectedMonth, year, onSelectPeriod])

  return (
    <Card>
      <CardHeader>
        <CardTitle>Monthly Spending</CardTitle>
        <CardDescription>
          <div className="monthly-spending-chart__title-row">
            <span className="monthly-spending-chart__year-label">{year}</span>
            <span className="monthly-spending-chart__total">
              -{currencySymbol}{yearTotal.toFixed(2)}
            </span>
          </div>
        </CardDescription>
        <CardAction>
          <div className="monthly-spending-chart__nav">
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => onSelectPeriod({ year: year - 1, month: selectedMonth })}
              aria-label="Previous year"
            >
              <ChevronLeft size={16} />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => onSelectPeriod({ year: year + 1, month: selectedMonth })}
              disabled={!canGoForward}
              aria-label="Next year"
            >
              <ChevronRight size={16} />
            </Button>
          </div>
        </CardAction>
      </CardHeader>
      <CardContent ref={contentRef} style={{ flex: 1 }}>
        {isLoading ? (
          <div className="monthly-spending-chart__skeleton" />
        ) : (
          <AgCharts options={chartOptions} style={{ width: '100%' }} />
        )}
      </CardContent>
    </Card>
  )
}
