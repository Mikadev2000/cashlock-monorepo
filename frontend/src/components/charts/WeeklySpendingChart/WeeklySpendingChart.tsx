import { useState, useMemo, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router'
import { AgCharts } from 'ag-charts-react'
import type { AgChartOptions } from 'ag-charts-community'
import {
  addWeeks, startOfWeek, endOfWeek, eachDayOfInterval,
  format, getMonth, getYear, getDaysInMonth, getDate,
} from 'date-fns'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useQueryClient } from '@tanstack/react-query'
import { spendingByDayOptions, useSpendingByDay } from '@/api/analytics'
import { useCurrency } from '@/context/CurrencyContext'
import { useTheme } from '@/context/ThemeContext'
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

interface WeeklySpendingChartProps {
  accountId?: string | null
}

export function WeeklySpendingChart({ accountId }: WeeklySpendingChartProps = {}) {
  const { currencySymbol } = useCurrency()
  const { theme } = useTheme()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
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

  const today = useMemo(() => new Date(), [])

  const { weekStart, weekEnd } = useMemo(() => {
    const anchorDay = addWeeks(today, weekOffset)
    return {
      weekStart: startOfWeek(anchorDay, { weekStartsOn: 1 }),
      weekEnd:   endOfWeek(anchorDay,   { weekStartsOn: 1 }),
    }
  }, [today, weekOffset])

  const fromKey = format(weekStart, 'yyyy-MM-dd')
  const toKey   = format(weekEnd,   'yyyy-MM-dd')

  const weekMonth   = getMonth(weekStart) + 1 // 1-indexed
  const weekYear    = getYear(weekStart)
  const weekEndYear = getYear(weekEnd)
  const spansYears  = weekEndYear !== weekYear

  // Fetch a whole year of daily sums (shared cache with MonthlySpendingChart) and slice
  // the week client-side, so week navigation within a year needs no extra requests.
  const { data: yearSums, isLoading: isYearLoading } = useSpendingByDay(
    `${weekYear}-01-01`, `${weekYear}-12-31`, { accountId },
  )
  const { data: nextYearSums, isLoading: isNextYearLoading } = useSpendingByDay(
    `${weekEndYear}-01-01`, `${weekEndYear}-12-31`, { accountId }, { enabled: spansYears },
  )
  const isLoading = isYearLoading || (spansYears && isNextYearLoading)

  // Approaching the start of the year — warm the previous year so crossing Jan 1 is instant.
  useEffect(() => {
    if (weekMonth !== 1) return
    const prevYear = weekYear - 1
    queryClient.prefetchQuery(spendingByDayOptions(`${prevYear}-01-01`, `${prevYear}-12-31`, { accountId }))
  }, [queryClient, weekMonth, weekYear, accountId])

  const allDayTotals = useMemo(() => {
    const map: Record<string, number> = {}
    yearSums?.forEach(d => { map[d.date] = d.total })
    if (spansYears) nextYearSums?.forEach(d => { map[d.date] = d.total })
    return map
  }, [yearSums, nextYearSums, spansYears])

  const spendByDay = useMemo(() => {
    const map: Record<string, number> = {}
    for (const [date, total] of Object.entries(allDayTotals)) {
      if (date >= fromKey && date <= toKey) map[date] = total
    }
    return map
  }, [allDayTotals, fromKey, toKey])

  const weeklyTotal = useMemo(
    () => Object.values(spendByDay).reduce((s, v) => s + v, 0),
    [spendByDay],
  )

  const dailyAverage = useMemo(() => {
    const monthPrefix = `${weekYear}-${String(weekMonth).padStart(2, '0')}-`
    const total = (yearSums ?? [])
      .filter(d => d.date.startsWith(monthPrefix))
      .reduce((s, d) => s + d.total, 0)
    const isCurrentMonth = weekYear === getYear(today) && weekMonth === getMonth(today) + 1
    const daysInMonth  = getDaysInMonth(new Date(weekYear, weekMonth - 1, 1))
    const daysElapsed  = isCurrentMonth ? getDate(today) : daysInMonth
    return daysElapsed > 0 ? total / daysElapsed : 0
  }, [yearSums, weekYear, weekMonth, today])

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
        cursor: 'pointer',
        tooltip: {
          renderer: ({ datum }: { datum: DayDatum }) => ({
            heading: datum.label,
            data: [{ label: '', value: `${currencySymbol}${datum.total.toFixed(2)}` }],
          }),
        },
        listeners: {
          seriesNodeClick: () => {
            navigate(`/transactions?dateFrom=${fromKey}&dateTo=${toKey}`)
          },
        },
      },
      ...(dailyAverage > 0 ? [{
        type: 'line' as const,
        xKey: 'label',
        yKey: 'average',
        stroke: css('--cl-colour-text-muted'),
        strokeWidth: 1.5,
        lineDash: [4, 4],
        marker: { enabled: false },
        tooltip: {
          renderer: ({ datum }: { datum: DayDatum }) => ({
            heading: 'Daily Avg (Month)',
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
  }), [chartData, weeklyTotal, currencySymbol, theme, contentHeight, navigate, fromKey, toKey])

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
