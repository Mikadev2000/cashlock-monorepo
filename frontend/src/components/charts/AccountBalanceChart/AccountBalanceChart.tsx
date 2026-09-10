import { useState, useMemo, useEffect, useRef } from 'react'
import { AgCharts } from 'ag-charts-react'
import type { AgChartOptions } from 'ag-charts-community'
import { subMonths, format, parseISO } from 'date-fns'
import { useAccountBalanceHistory } from '@/api/accounts'
import { useCurrency } from '@/context/CurrencyContext'
import { useTheme } from '@/context/ThemeContext'
import { Card, CardHeader, CardTitle, CardDescription, CardAction, CardContent } from '@/components/ui/Card/Card'
import { Button } from '@/components/ui/Button/Button'
import './AccountBalanceChart.scss'

interface BalanceDatum {
  date: Date
  balance: number
}

const css = (token: string): string => {
  const style = getComputedStyle(document.documentElement)
  let value = style.getPropertyValue(token).trim()
  const match = value.match(/^var\((--[\w-]+)\)$/)
  if (match) value = style.getPropertyValue(match[1]).trim()
  return value
}

const RANGE_OPTIONS = [
  { label: '3M', months: 3 },
  { label: '6M', months: 6 },
  { label: '1Y', months: 12 },
]

interface AccountBalanceChartProps {
  accountId: string
}

export function AccountBalanceChart({ accountId }: AccountBalanceChartProps) {
  const { currencySymbol } = useCurrency()
  const { theme } = useTheme()
  const [rangeMonths, setRangeMonths] = useState(6)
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
  const from = useMemo(() => format(subMonths(today, rangeMonths), 'yyyy-MM-dd'), [today, rangeMonths])
  const to = useMemo(() => format(today, 'yyyy-MM-dd'), [today])

  const { data: points, isLoading, isError } = useAccountBalanceHistory(accountId, from, to)

  const chartData = useMemo<BalanceDatum[]>(
    () => (points ?? []).map(p => ({ date: parseISO(p.date), balance: p.balance })),
    [points],
  )

  const latestBalance = chartData.length > 0 ? chartData[chartData.length - 1].balance : null

  const chartOptions = useMemo<AgChartOptions>(() => ({
    data: chartData,
    height: contentHeight,
    padding: { top: 8, right: 8, bottom: 0, left: 0 },
    background: { visible: false },
    tooltip: { mode: 'single' },
    series: [
      {
        type: 'area',
        xKey: 'date',
        yKey: 'balance',
        stroke: css('--cl-colour-chart-categorical-default-01'),
        fill: css('--cl-colour-chart-categorical-default-01'),
        fillOpacity: 0.15,
        strokeWidth: 2,
        marker: { enabled: false },
        tooltip: {
          renderer: ({ datum }: { datum: BalanceDatum }) => ({
            heading: format(datum.date, 'd MMM yyyy'),
            data: [{ label: '', value: `${currencySymbol}${datum.balance.toFixed(2)}` }],
          }),
        },
      },
    ],
    axes: {
      x: {
        type: 'time',
        gridLine: { enabled: false },
        line: { enabled: false },
        label: {
          color: css('--cl-colour-text-light'),
          fontSize: 11,
        },
      },
      y: {
        type: 'number',
        nice: true,
        label: { enabled: false },
        title: {
          enabled: true,
          text: `Balance (${currencySymbol})`,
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
        <CardTitle>Balance Over Time</CardTitle>
        <CardDescription>
          {latestBalance !== null && (
            <span className="account-balance-chart__latest">
              {currencySymbol}{latestBalance.toFixed(2)}
            </span>
          )}
        </CardDescription>
        <CardAction>
          <div className="account-balance-chart__range">
            {RANGE_OPTIONS.map(opt => (
              <Button
                key={opt.months}
                variant={rangeMonths === opt.months ? 'secondary' : 'ghost'}
                size="xs"
                onClick={() => setRangeMonths(opt.months)}
              >
                {opt.label}
              </Button>
            ))}
          </div>
        </CardAction>
      </CardHeader>
      <CardContent ref={contentRef} style={{ flex: 1 }}>
        {isLoading ? (
          <div className="account-balance-chart__skeleton" />
        ) : isError ? (
          <div className="account-balance-chart__empty">Couldn't load balance history. Try again shortly.</div>
        ) : chartData.length === 0 ? (
          <div className="account-balance-chart__empty">No transactions yet for this account.</div>
        ) : (
          <AgCharts options={chartOptions} style={{ width: '100%' }} />
        )}
      </CardContent>
    </Card>
  )
}
