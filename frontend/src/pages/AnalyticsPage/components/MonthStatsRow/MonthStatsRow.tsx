import { TrendingUp, TrendingDown } from 'lucide-react'
import { format } from 'date-fns'
import { useMonthStats } from '@/api/analytics'
import { useCurrency } from '@/context/CurrencyContext'
import { usePayPeriod } from '@/hooks/usePayPeriod'
import {
  isSamePeriod, periodDayIndex, periodEnd, periodLength, periodStart, shiftPeriod, yearStart,
  type PeriodKey,
} from '@/lib/periods'
import { Card, CardContent } from '@/components/ui/Card/Card'
import './MonthStatsRow.scss'

function fmt(symbol: string, amount: number): string {
  if (amount >= 1000) return `${symbol}${(amount / 1000).toFixed(amount % 1000 === 0 ? 0 : 1)}k`
  return `${symbol}${amount.toFixed(2)}`
}

/**
 * Labels for the month cards. Calendar months keep their month names ("Jan–Nov 2026");
 * pay-cycle periods show their real dates ("15 Jan–3 Dec 2026").
 */
function periodLabels(period: PeriodKey, startDay: number, isCurrent: boolean, today: Date) {
  const start = periodStart(period, startDay)
  const end = periodEnd(period, startDay)
  const prevEnd = periodEnd(shiftPeriod(period, -1), startDay)

  if (startDay === 1) {
    return {
      sinceLabel: `end-${format(prevEnd, 'MMM')}`,
      ytdLabel: `Jan–${format(start, 'MMM')} ${period.year}`,
      statLabel: isCurrent ? 'This Month' : format(start, 'MMM yyyy'),
    }
  }

  const ytdEnd = isCurrent ? today : end
  return {
    sinceLabel: format(prevEnd, 'd MMM'),
    ytdLabel: `${format(yearStart(period.year, startDay), 'd MMM')}–${format(ytdEnd, 'd MMM yyyy')}`,
    statLabel: isCurrent ? 'This Month' : `${format(start, 'd MMM')} – ${format(end, 'd MMM yyyy')}`,
  }
}

interface MonthStatsRowProps {
  accountId?: string | null
  year?: number
  month?: number // 1-indexed
}

export function MonthStatsRow({ accountId, year, month }: MonthStatsRowProps = {}) {
  const { currencySymbol } = useCurrency()

  const { startDay, current } = usePayPeriod()
  const today = new Date()

  const currentYear  = year  ?? current.year
  const currentMonth = month ?? current.month
  const period = { year: currentYear, month: currentMonth }

  const isCurrentMonth = isSamePeriod(period, current)
  const daysInMonth    = periodLength(period, startDay)
  const daysElapsed    = isCurrentMonth ? periodDayIndex(today, period, startDay) : daysInMonth

  const { data, isLoading } = useMonthStats(currentYear, currentMonth, { accountId })

  if (isLoading || !data) {
    return (
      <div className="month-stats-row">
        {Array.from({ length: 5 }).map((_, i) => (
          <Card key={i}>
            <CardContent>
              <div className="month-stat-card__skeleton" />
            </CardContent>
          </Card>
        ))}
      </div>
    )
  }

  const { sinceLabel, ytdLabel, statLabel } = periodLabels(period, startDay, isCurrentMonth, today)

  const pctVsLast = data.prevMonthTotal > 0
    ? ((data.total - data.prevMonthTotal) / data.prevMonthTotal) * 100
    : null

  const pctVsLastYear = data.prevYearSamePeriodTotal > 0
    ? ((data.yearTotal - data.prevYearSamePeriodTotal) / data.prevYearSamePeriodTotal) * 100
    : null

  const dailyAvg  = daysElapsed > 0 ? data.total / daysElapsed : 0
  const projected = dailyAvg * daysInMonth

  const cards = [
    {
      label: `Year Total`,
      value: fmt(currencySymbol, data.yearTotal),
      valueClass: 'month-stat-card__value--spend',
      desc: pctVsLastYear === null
        ? ytdLabel
        : (() => {
            const up  = pctVsLastYear >= 0
            const pct = Math.abs(pctVsLastYear).toFixed(0)
            return { up, text: `${pct}% vs same period last year` }
          })(),
    },
    {
      label: statLabel,
      value: fmt(currencySymbol, data.total),
      valueClass: 'month-stat-card__value--spend',
      desc: pctVsLast === null
        ? `No data for last month`
        : (() => {
            const up    = pctVsLast >= 0
            const pct   = Math.abs(pctVsLast).toFixed(0)
            const diff  = Math.abs(data.total - data.prevMonthTotal)
            const sign  = up ? '+' : '−'
            return {
              up,
              text: `${pct}% (${sign}${fmt(currencySymbol, diff)}) since ${sinceLabel}`,
            }
          })(),
    },
    {
      label: 'Biggest Transaction',
      value: data.biggestAmount !== null ? fmt(currencySymbol, data.biggestAmount) : '—',
      valueClass: 'month-stat-card__value--neutral',
      desc: data.biggestLabel ?? '—',
    },
    {
      label: 'Daily Average',
      value: fmt(currencySymbol, dailyAvg),
      valueClass: 'month-stat-card__value--neutral',
      desc: `over ${daysElapsed} day${daysElapsed !== 1 ? 's' : ''} this month`,
    },
    {
      label: 'Projected Month-End',
      value: fmt(currencySymbol, projected),
      valueClass: 'month-stat-card__value--neutral',
      desc: `based on ${daysElapsed} of ${daysInMonth} days`,
    },
  ]

  return (
    <div className="month-stats-row">
      {cards.map((card) => {
        const descIsObj = typeof card.desc === 'object' && card.desc !== null && 'text' in card.desc
        const descObj   = descIsObj ? (card.desc as { up: boolean; text: string }) : null

        return (
          <Card key={card.label}>
            <CardContent className="month-stat-card">
              <span className="month-stat-card__label">{card.label}</span>
              <span className={`month-stat-card__value ${card.valueClass}`}>
                {card.value}
              </span>
              {descObj ? (
                <span className={`month-stat-card__desc month-stat-card__desc--${descObj.up ? 'up' : 'down'}`}>
                  {descObj.up
                    ? <TrendingUp size={12} className="month-stat-card__trend-icon" />
                    : <TrendingDown size={12} className="month-stat-card__trend-icon" />
                  }
                  {descObj.text}
                </span>
              ) : (
                <span className="month-stat-card__desc">{card.desc as string}</span>
              )}
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}
