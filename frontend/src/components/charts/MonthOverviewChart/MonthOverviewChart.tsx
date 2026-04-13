import { useMemo, useEffect, useRef, useState } from 'react'
import { AgCharts } from 'ag-charts-react'
import type { AgChartOptions } from 'ag-charts-community'
import { getYear, getMonth, getDate, parseISO } from 'date-fns'
import { useTransactions } from '@/api/transactions'
import { useCurrency } from '@/context/CurrencyContext'
import { useTheme } from '@/context/ThemeContext'
import { MOCK_TRANSACTIONS } from '@/data/mockTransactions'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/Card/Card'
import './MonthOverviewChart.scss'

const MONTH_KEYS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'] as const
const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

interface DayDatum {
  day: number
  jan: number; feb: number; mar: number; apr: number
  may: number; jun: number; jul: number; aug: number
  sep: number; oct: number; nov: number; dec: number
}

const css = (token: string): string => {
  const style = getComputedStyle(document.documentElement)
  let value = style.getPropertyValue(token).trim()
  const match = value.match(/^var\((--[\w-]+)\)$/)
  if (match) value = style.getPropertyValue(match[1]).trim()
  return value
}

export function MonthOverviewChart() {
  const { data: apiTransactions, isLoading } = useTransactions()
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

  const isMock = !isLoading && !apiTransactions?.length
  const transactions = isMock ? MOCK_TRANSACTIONS : (apiTransactions ?? [])

  const currentYear = useMemo(() => getYear(new Date()), [])

  // Accumulate spending per month per day-of-month for the current year
  const spendMap = useMemo(() => {
    const map: Record<number, Record<number, number>> = {}
    for (let m = 0; m < 12; m++) map[m] = {}

    transactions
      .filter(t => t.type === 'DEBIT' && getYear(parseISO(t.date)) === currentYear)
      .forEach(t => {
        const d = parseISO(t.date)
        const month = getMonth(d)       // 0–11
        const day   = getDate(d)        // 1–31
        map[month][day] = (map[month][day] ?? 0) + t.amount
      })

    return map
  }, [transactions, currentYear])

  const monthsWithData = useMemo(() =>
    new Set(
      Object.entries(spendMap)
        .filter(([, days]) => Object.values(days).some(v => v > 0))
        .map(([m]) => Number(m)),
    ),
    [spendMap],
  )

  const totalSpending = useMemo(() =>
    Object.values(spendMap).flatMap(Object.values).reduce((s, v) => s + v, 0),
    [spendMap],
  )

  const chartData = useMemo<DayDatum[]>(() =>
    Array.from({ length: 31 }, (_, i) => {
      const day = i + 1
      const datum: DayDatum = {
        day,
        jan: 0, feb: 0, mar: 0, apr: 0,
        may: 0, jun: 0, jul: 0, aug: 0,
        sep: 0, oct: 0, nov: 0, dec: 0,
      }
      MONTH_KEYS.forEach((key, m) => {
        datum[key] = spendMap[m][day] ?? 0
      })
      return datum
    }),
    [spendMap],
  )

  const chartOptions = useMemo<AgChartOptions>(() => ({
    data: chartData,
    height: contentHeight,
    padding: { top: 8, right: 0, bottom: 0, left: 0 },
    background: { visible: false },
    tooltip: { mode: 'shared' },
    theme: {
      overrides: {
        line: {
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
    } as any,
    series: MONTH_KEYS.map((key, i) => ({
      type: 'line' as const,
      xKey: 'day',
      yKey: key,
      yName: MONTH_NAMES[i],
      visible: monthsWithData.has(i),
      strokeWidth: 2,
      marker: { enabled: false },
      tooltip: {
        renderer: ({ datum, yName }: { datum: DayDatum; yName?: string }) => ({
          heading: `Day ${datum.day}`,
          data: [{ label: yName ?? MONTH_NAMES[i], value: `${currencySymbol}${(datum[key] as number).toFixed(2)}` }],
        }),
      },
    })),
    axes: {
      x: {
        type: 'category',
        gridLine: { enabled: false },
        line: { enabled: false },
        tick: { enabled: false },
        label: {
          formatter: ({ value }: { value: string }) =>
            Number(value) === 1 || Number(value) % 5 === 0 ? String(value) : '',
          color: css('--cl-colour-text-light'),
          fontSize: 12,
        },
      },
      y: {
        type: 'number',
        nice: true,
        title: {
          text: `Spending (${currencySymbol})`,
          color: css('--cl-colour-text-light'),
        },
        label: {
          enabled: true,
          color: css('--cl-colour-text-light'),
          fontSize: 11,
          formatter: ({ value }: { value: number }) => {
            if (value >= 1000) return `${currencySymbol}${(value / 1000).toFixed(value % 1000 === 0 ? 0 : 1)}k`
            return `${currencySymbol}${value}`
          },
        },
        gridLine: {
          style: [{ stroke: css('--cl-colour-border-muted'), lineDash: [] }],
        },
        line: { enabled: false },
      },
    } as any,
    legend: {
      enabled: true,
      position: 'bottom',
      item: {
        label: {
          color: css('--cl-colour-text-light'),
          fontSize: 12,
        },
      },
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [chartData, monthsWithData, currencySymbol, theme, contentHeight])

  return (
    <Card>
      <CardHeader>
        <CardTitle>Month Overview</CardTitle>
        <CardDescription>
          <div className="month-overview-chart__title-row">
            <span className="month-overview-chart__year-label">{currentYear}</span>
            <span className="month-overview-chart__total">
              -{currencySymbol}{totalSpending.toFixed(2)}
            </span>
          </div>
        </CardDescription>
      </CardHeader>
      <CardContent ref={contentRef} style={{ flex: 1 }}>
        {isLoading ? (
          <div className="month-overview-chart__skeleton" />
        ) : (
          <AgCharts options={chartOptions} style={{ width: '100%' }} />
        )}
      </CardContent>
    </Card>
  )
}
