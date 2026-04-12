import { useState, useMemo } from 'react'
import {
  BarChart, Bar, Cell, XAxis, YAxis, CartesianGrid,
  Tooltip, ReferenceLine, ResponsiveContainer,
} from 'recharts'
import type { TooltipProps } from 'recharts'
import {
  addWeeks, startOfWeek, endOfWeek, eachDayOfInterval,
  format, isBefore, isSameDay, startOfDay,
} from 'date-fns'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useTransactions } from '@/api/transactions'
import { useCurrency } from '@/context/CurrencyContext'
import { MOCK_TRANSACTIONS } from '@/data/mockTransactions'
import { Card, CardHeader, CardTitle, CardAction, CardContent } from '@/components/ui/Card/Card'
import { Button } from '@/components/ui/Button/Button'
import './WeeklySpendingChart.scss'

type DayState = 'past' | 'today' | 'future'

interface DayDatum {
  label: string
  date: string
  total: number
  state: DayState
}

const BAR_COLOURS: Record<DayState, string> = {
  past:   'var(--cl-colour-chart-sequential-blue-02)',
  today:  'var(--cl-colour-chart-sequential-blue-05)',
  future: 'var(--cl-colour-base-gray-4)',
}

function ChartTooltip({ active, payload, currencySymbol }: TooltipProps<number, string> & { currencySymbol: string }) {
  if (!active || !payload?.length) return null
  const d = payload[0].payload as DayDatum
  return (
    <div className="weekly-spending-chart__tooltip">
      <span className="weekly-spending-chart__tooltip-label">{d.label}</span>
      <span className="weekly-spending-chart__tooltip-value">
        {currencySymbol}{d.total.toFixed(2)}
      </span>
    </div>
  )
}

export function WeeklySpendingChart() {
  const { data: apiTransactions, isLoading } = useTransactions()
  const { currencySymbol } = useCurrency()
  const [weekOffset, setWeekOffset] = useState(0)

  const isMock = !isLoading && !apiTransactions?.length
  const transactions = isMock ? MOCK_TRANSACTIONS : (apiTransactions ?? [])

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

  const chartData = useMemo<DayDatum[]>(() =>
    eachDayOfInterval({ start: weekStart, end: weekEnd }).map(day => {
      const key = format(day, 'yyyy-MM-dd')
      const dayStart = startOfDay(today)
      return {
        label: format(day, 'EEE'),
        date:  key,
        total: spendByDay[key] ?? 0,
        state: isBefore(day, dayStart) ? 'past'
             : isSameDay(day, today)   ? 'today'
             : 'future',
      }
    }),
    [spendByDay, weekStart, weekEnd, today]
  )

  const weeklyTotal  = chartData.reduce((s, d) => s + d.total, 0)
  const dailyAverage = weeklyTotal / 7
  const weekLabel    = `${format(weekStart, 'MMM d')} – ${format(weekEnd, 'MMM d')}`
  const canGoForward = weekOffset < 0

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <div className="weekly-spending-chart__title-row">
            <span className="weekly-spending-chart__week-label">{weekLabel}</span>
            <span className="weekly-spending-chart__total">
              {currencySymbol}{weeklyTotal.toFixed(2)}
            </span>
          </div>
        </CardTitle>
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
      <CardContent>
        {isLoading ? (
          <div className="weekly-spending-chart__skeleton" />
        ) : (
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={chartData} barCategoryGap="30%" margin={{ top: 8, right: 0, bottom: 0, left: 0 }}>
              <CartesianGrid vertical={false} stroke="var(--cl-colour-border-muted)" />
              <XAxis
                dataKey="label"
                axisLine={false}
                tickLine={false}
                tick={{ fill: 'var(--cl-colour-text-muted)', fontSize: 12 }}
              />
              <YAxis hide />
              <Tooltip
                cursor={{ fill: 'var(--cl-colour-surface-secondary)' }}
                content={(props) => <ChartTooltip {...props} currencySymbol={currencySymbol} />}
              />
              {weeklyTotal > 0 && (
                <ReferenceLine
                  y={dailyAverage}
                  stroke="var(--cl-colour-text-muted)"
                  strokeDasharray="4 4"
                  strokeWidth={1.5}
                  ifOverflow="extendDomain"
                />
              )}
              <Bar dataKey="total" radius={[4, 4, 0, 0]} maxBarSize={40}>
                {chartData.map(entry => (
                  <Cell key={entry.date} fill={BAR_COLOURS[entry.state]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  )
}
