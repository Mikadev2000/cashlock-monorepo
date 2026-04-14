import { useState, useMemo, useEffect, useRef } from 'react'
import { AgCharts } from 'ag-charts-react'
import type { AgChartOptions } from 'ag-charts-community'
import {
  addWeeks, startOfWeek, endOfWeek, eachDayOfInterval,
  format,
} from 'date-fns'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useTransactions } from '@/api/transactions'
import { useCurrency } from '@/context/CurrencyContext'
import { useTheme } from '@/context/ThemeContext'
import { MOCK_TRANSACTIONS } from '@/data/mockTransactions'
import { Card, CardHeader, CardTitle, CardDescription, CardAction, CardContent } from '@/components/ui/Card/Card'
import { Button } from '@/components/ui/Button/Button'
import './WeeklySpendingChart.scss'

interface DayDatum {
  label: string
  date: string
  total: number
  average: number
}

const css = (token: string): string => {
  const style = getComputedStyle(document.documentElement)
  let value = style.getPropertyValue(token).trim()
  const match = value.match(/^var\((--[\w-]+)\)$/)
  if (match) value = style.getPropertyValue(match[1]).trim()
  return value
}

export function WeeklySpendingChart() {
  const { data: apiTransactions, isLoading } = useTransactions()
  const { currencySymbol } = useCurrency()
  const { theme } = useTheme()
  const [weekOffset, setWeekOffset] = useState(0)
  const contentRef = useRef<HTMLDivElement>(null)
  const [contentHeight, setContentHeight] = useState(220)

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
  const transactions = useMemo(
    () => isMock ? MOCK_TRANSACTIONS : (apiTransactions ?? []),
    [isMock, apiTransactions],
  )

  const today = useMemo(() => new Date(), [])

  const { weekStart, weekEnd } = useMemo(() => {
    const anchorDay = addWeeks(today, weekOffset)
    return {
      weekStart: startOfWeek(anchorDay, { weekStartsOn: 1 }),
      weekEnd:   endOfWeek(anchorDay,   { weekStartsOn: 1 }),
    }
  }, [today, weekOffset])

  const spendByDay = useMemo(() => {
    const startKey = format(weekStart, 'yyyy-MM-dd')
    const endKey   = format(weekEnd,   'yyyy-MM-dd')
    return transactions
      .filter(t => t.type === 'DEBIT' && t.date >= startKey && t.date <= endKey)
      .reduce<Record<string, number>>((acc, t) => {
        acc[t.date] = (acc[t.date] ?? 0) + t.amount
        return acc
      }, {})
  }, [transactions, weekStart, weekEnd])

  const weeklyTotal = useMemo(
    () => Object.values(spendByDay).reduce((s, v) => s + v, 0),
    [spendByDay],
  )

  const dailyAverage = weeklyTotal / 7

  const chartData = useMemo<DayDatum[]>(() =>
    eachDayOfInterval({ start: weekStart, end: weekEnd }).map(day => ({
      label:   format(day, 'EEE'),
      date:    format(day, 'yyyy-MM-dd'),
      total:   spendByDay[format(day, 'yyyy-MM-dd')] ?? 0,
      average: dailyAverage,
    })),
    [spendByDay, weekStart, weekEnd, dailyAverage],
  )

  const weekLabel    = `${format(weekStart, 'MMM d')} – ${format(weekEnd, 'MMM d')}`
  const canGoForward = weekOffset < 0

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
        widthRatio: 0.6,
        fill: css('--cl-colour-chart-categorical-default-01'),
        strokeWidth: 0,
        tooltip: {
          renderer: ({ datum }: { datum: DayDatum }) => ({
            heading: datum.label,
            data: [{ label: '', value: `${currencySymbol}${datum.total.toFixed(2)}` }],
          }),
        },
      },
      ...(weeklyTotal > 0 ? [{
        type: 'line' as const,
        xKey: 'label',
        yKey: 'average',
        stroke: css('--cl-colour-text-muted'),
        strokeWidth: 1.5,
        lineDash: [4, 4],
        marker: { enabled: false },
        tooltip: {
          renderer: ({ datum }: { datum: DayDatum }) => ({
            heading: 'Daily Average',
            data: [{ label: '', value: `${currencySymbol}${datum.average.toFixed(2)}` }],
          }),
        },
      }] : []),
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
  }), [chartData, weeklyTotal, currencySymbol, theme, contentHeight])

  return (
    <Card>
      <CardHeader>
        <CardTitle>Weekly Spending</CardTitle>
        <CardDescription>
          <div className="weekly-spending-chart__title-row">
            <span className="weekly-spending-chart__week-label">{weekLabel}</span>
            <span className="weekly-spending-chart__total">
              -{currencySymbol}{weeklyTotal.toFixed(2)}
            </span>
          </div>
        </CardDescription>
        <CardAction>
          <div className="weekly-spending-chart__nav">
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => setWeekOffset(o => o - 1)}
              aria-label="Previous week"
            >
              <ChevronLeft size={16} />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => setWeekOffset(o => o + 1)}
              disabled={!canGoForward}
              aria-label="Next week"
            >
              <ChevronRight size={16} />
            </Button>
          </div>
        </CardAction>
      </CardHeader>
      <CardContent ref={contentRef} style={{ flex: 1 }}>
        {isLoading ? (
          <div className="weekly-spending-chart__skeleton" />
        ) : (
          <AgCharts options={chartOptions} style={{ width: '100%' }} />
        )}
      </CardContent>
    </Card>
  )
}
