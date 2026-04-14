import { useMemo } from 'react'
import { TrendingUp, TrendingDown } from 'lucide-react'
import {
  getYear, getMonth, getDate, getDaysInMonth,
  parseISO, subMonths, subYears, format,
} from 'date-fns'
import { useTransactions } from '@/api/transactions'
import { useCurrency } from '@/context/CurrencyContext'
import { MOCK_TRANSACTIONS } from '@/data/mockTransactions'
import { Card, CardContent } from '@/components/ui/Card/Card'
import './MonthStatsRow.scss'

function fmt(symbol: string, amount: number): string {
  if (amount >= 1000) return `${symbol}${(amount / 1000).toFixed(amount % 1000 === 0 ? 0 : 1)}k`
  return `${symbol}${amount.toFixed(2)}`
}

export function MonthStatsRow() {
  const { data: apiTransactions, isLoading } = useTransactions()
  const { currencySymbol } = useCurrency()

  const stats = useMemo(() => {
    const transactions = !isLoading && !apiTransactions?.length
      ? MOCK_TRANSACTIONS
      : (apiTransactions ?? [])

    const today = new Date()
    const currentYear  = getYear(today)
    const currentMonth = getMonth(today)
    const daysElapsed  = getDate(today)
    const daysInMonth  = getDaysInMonth(today)

    const debits = transactions.filter(t => t.type === 'DEBIT')

    // This month
    const thisMonthDebits = debits.filter(t => {
      const d = parseISO(t.date)
      return getYear(d) === currentYear && getMonth(d) === currentMonth
    })
    const thisMonthTotal = thisMonthDebits.reduce((s, t) => s + t.amount, 0)

    // Last month
    const lastMonthDate  = subMonths(today, 1)
    const lastMonthTotal = debits
      .filter(t => {
        const d = parseISO(t.date)
        return getYear(d) === getYear(lastMonthDate) && getMonth(d) === getMonth(lastMonthDate)
      })
      .reduce((s, t) => s + t.amount, 0)
    const pctVsLast = lastMonthTotal > 0
      ? ((thisMonthTotal - lastMonthTotal) / lastMonthTotal) * 100
      : null
    const lastMonthName = format(lastMonthDate, 'MMM')

    // Biggest transaction this month
    const biggest = thisMonthDebits.sort((a, b) => b.amount - a.amount)[0] ?? null
    const biggestLabel = biggest?.brandName ?? biggest?.description ?? '—'

    // Daily average & projection
    const dailyAvg  = daysElapsed > 0 ? thisMonthTotal / daysElapsed : 0
    const projected = dailyAvg * daysInMonth

    // Year total
    const yearTotal = debits
      .filter(t => getYear(parseISO(t.date)) === currentYear)
      .reduce((s, t) => s + t.amount, 0)

    // Same period last year
    const lastYearCutoff = subYears(today, 1)
    const lastYearTotal  = debits
      .filter(t => {
        const d = parseISO(t.date)
        return getYear(d) === currentYear - 1 && d <= lastYearCutoff
      })
      .reduce((s, t) => s + t.amount, 0)
    const pctVsLastYear = lastYearTotal > 0
      ? ((yearTotal - lastYearTotal) / lastYearTotal) * 100
      : null

    return {
      thisMonthTotal, pctVsLast, lastMonthName,
      lastMonthTotal,
      biggest, biggestLabel,
      dailyAvg, daysElapsed, daysInMonth, projected,
      yearTotal, pctVsLastYear, currentYear,
      currentMonthName: format(today, 'MMM'),
    }
  }, [apiTransactions, isLoading])

  if (isLoading) {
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

  const cards = [
    {
      label: `Year Total`,
      value: fmt(currencySymbol, stats.yearTotal),
      valueClass: 'month-stat-card__value--spend',
      desc: (() => {
        if (stats.pctVsLastYear === null) {
          return `Jan–${stats.currentMonthName} ${stats.currentYear}`
        }
        const up  = stats.pctVsLastYear >= 0
        const pct = Math.abs(stats.pctVsLastYear).toFixed(0)
        return { up, text: `${pct}% vs same period last year` }
      })(),
    },
    {
      label: 'This Month',
      value: fmt(currencySymbol, stats.thisMonthTotal),
      valueClass: 'month-stat-card__value--spend',
      desc: (() => {
        if (stats.pctVsLast === null) return `No data for last month`
        const up    = stats.pctVsLast >= 0
        const pct   = Math.abs(stats.pctVsLast).toFixed(0)
        const diff  = Math.abs(stats.thisMonthTotal - stats.lastMonthTotal)
        const sign  = up ? '+' : '−'
        return {
          up,
          text: `${pct}% (${sign}${fmt(currencySymbol, diff)}) since end-${stats.lastMonthName}`,
        }
      })(),
    },
    {
      label: 'Biggest Transaction',
      value: stats.biggest ? fmt(currencySymbol, stats.biggest.amount) : '—',
      valueClass: 'month-stat-card__value--neutral',
      desc: stats.biggestLabel,
    },
    {
      label: 'Daily Average',
      value: fmt(currencySymbol, stats.dailyAvg),
      valueClass: 'month-stat-card__value--neutral',
      desc: `over ${stats.daysElapsed} day${stats.daysElapsed !== 1 ? 's' : ''} this month`,
    },
    {
      label: 'Projected Month-End',
      value: fmt(currencySymbol, stats.projected),
      valueClass: 'month-stat-card__value--neutral',
      desc: `based on ${stats.daysElapsed} of ${stats.daysInMonth} days`,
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
