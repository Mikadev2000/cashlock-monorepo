import { useMemo } from 'react'
import { format, subMonths } from 'date-fns'
import { useTotals, useSpendingByCategory } from '@/api/analytics'
import { cn } from '@/lib/utils'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/Card/Card'
import { ForecastCashFlowChart } from '@/components/charts/ForecastCashFlowChart/ForecastCashFlowChart'
import type { Fmt } from './forecastShared'
import './ForecastRealityCard.scss'

const MONTHS = 3

interface ForecastRealityCardProps {
  freeMoney: number
  isNegative: boolean
  fmt: Fmt
}

export function ForecastRealityCard({ freeMoney, isNegative, fmt }: Readonly<ForecastRealityCardProps>) {
  const today = useMemo(() => new Date(), [])
  const from = useMemo(() => format(subMonths(today, MONTHS), 'yyyy-MM-dd'), [today])
  const to = useMemo(() => format(today, 'yyyy-MM-dd'), [today])

  const { data: totalsData, isLoading: totalsLoading } = useTotals(from, to, 'EXPENSE')
  // Fetched here so both queries start in parallel
  const { data: categoryData, isLoading: categoriesLoading } = useSpendingByCategory(from, to, { type: 'EXPENSE' })

  const avgMonthlySpend = totalsData ? totalsData.total / MONTHS : null
  const difference = avgMonthlySpend === null ? null : freeMoney - avgMonthlySpend

  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>Reality check &amp; spending projections</CardTitle>
          <CardDescription>{MONTHS}-month average compared against your actual transaction history</CardDescription>
        </div>
      </CardHeader>
      <CardContent className="forecast-reality">
        {totalsLoading ? (
          <div className="forecast-reality__skeleton" />
        ) : (
          <div className="forecast-reality__tiles">
            <div className="forecast-reality__tile">
              <span className="forecast-reality__tile-label">Forecast free money</span>
              <span className={cn('forecast-reality__tile-value', isNegative && 'forecast-reality__tile-value--negative')}>
                {isNegative ? '−' : ''}
                {fmt(freeMoney)}
              </span>
            </div>
            <div className="forecast-reality__tile">
              <span className="forecast-reality__tile-label">Actual avg spend</span>
              <span className="forecast-reality__tile-value">
                {avgMonthlySpend === null ? '—' : fmt(avgMonthlySpend)}
              </span>
            </div>
            <div className="forecast-reality__tile">
              <span className="forecast-reality__tile-label">Buffer / surplus</span>
              {difference === null ? (
                <span className="forecast-reality__tile-value">—</span>
              ) : (
                <span className="forecast-reality__tile-row">
                  <span
                    className={cn(
                      'forecast-reality__tile-value',
                      difference >= 0 ? 'forecast-reality__tile-value--positive' : 'forecast-reality__tile-value--negative',
                    )}
                  >
                    {difference >= 0 ? '+' : '−'}
                    {fmt(difference)}
                  </span>
                  <span
                    className={cn(
                      'forecast-reality__pill',
                      difference >= 0 ? 'forecast-reality__pill--ok' : 'forecast-reality__pill--over',
                    )}
                  >
                    {difference >= 0 ? 'On track, within budget' : 'Spending exceeds forecast'}
                  </span>
                </span>
              )}
            </div>
          </div>
        )}

        <div className="forecast-reality__insights">
          <ForecastCashFlowChart freeMoney={freeMoney} />
          <CategoryBars categories={categoryData} loading={categoriesLoading} fmt={fmt} />
        </div>
      </CardContent>
    </Card>
  )
}

type CategorySpend = NonNullable<ReturnType<typeof useSpendingByCategory>['data']>

function CategoryBars({
  categories,
  loading,
  fmt,
}: Readonly<{ categories: CategorySpend | undefined; loading: boolean; fmt: Fmt }>) {
  const top = useMemo(() => {
    if (!categories || categories.length === 0) return null
    const sorted = [...categories].sort((a, b) => b.total - a.total).slice(0, 8)
    const max = sorted[0]?.total ?? 0
    return sorted.map((c, i) => ({
      key: c.id ?? 'uncategorised',
      name: c.name ?? 'Uncategorised',
      monthlyAvg: c.total / MONTHS,
      barWidth: max > 0 ? (c.total / max) * 100 : 0,
      // Chart palette has ten categorical colours; cycle through them in rank order.
      colour: `var(--cl-colour-chart-categorical-default-${String((i % 10) + 1).padStart(2, '0')})`,
    }))
  }, [categories])

  if (loading) return <div className="forecast-reality__skeleton" />
  if (!top) return null

  return (
    <div className="forecast-reality__categories">
      <h3 className="forecast-reality__section-title">Top spending by category (monthly avg)</h3>
      <ul className="forecast-reality__category-list">
        {top.map(cat => (
          <li key={cat.key} className="forecast-reality__category">
            <div className="forecast-reality__category-head">
              <span className="forecast-reality__category-name">{cat.name}</span>
              <span className="forecast-reality__category-amount">{fmt(cat.monthlyAvg)}</span>
            </div>
            <div className="forecast-reality__bar">
              <div
                className="forecast-reality__bar-fill"
                style={{ width: `${cat.barWidth}%`, backgroundColor: cat.colour }}
              />
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
