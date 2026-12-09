import { cn } from '@/lib/utils'
import type { ForecastData } from '@/api/forecast'
import { Card, CardContent } from '@/components/ui/Card/Card'
import { computeForecast, percentOf } from '@/pages/ForecastPage/forecastMath'
import type { Fmt } from '@/pages/ForecastPage/forecastShared'
import './ForecastKpis.scss'

const BILL_NAMES_SHOWN = 3

function billSummary(data: ForecastData): string {
  const named = data.bills.filter(b => b.name.trim() !== '')
  if (data.bills.length === 0) return 'No bills added yet'
  const shown = named.slice(0, BILL_NAMES_SHOWN).map(b => b.name.trim())
  const rest = data.bills.length - shown.length
  const noun = data.bills.length === 1 ? 'bill' : 'bills'
  const names = shown.length > 0 ? `: ${shown.join(', ')}` : ''
  const more = rest > 0 && shown.length > 0 ? ` +${rest} more` : ''
  return `${data.bills.length} active ${noun}${names}${more}`
}

interface ForecastKpisProps {
  data: ForecastData
  totals: ReturnType<typeof computeForecast>
  fmt: Fmt
}

/** Income, bills and the free-money hero card. */
export function ForecastKpis({ data, totals, fmt }: Readonly<ForecastKpisProps>) {
  const { totalIncome, totalBills, freeMoney, isNegative, perWeek, perDay } = totals
  const basePercent = percentOf(data.baseIncome, totalIncome)
  const billsPercent = percentOf(totalBills, totalIncome)
  const freePercent = percentOf(freeMoney, totalIncome)

  return (
    <div className="forecast-kpis">
      <Card className="forecast-kpis__card">
        <CardContent className="forecast-kpis__content">
          <span className="forecast-kpis__label">Total income</span>
          <span className="forecast-kpis__value forecast-kpis__value--income">+{fmt(totalIncome)}</span>
          <span className="forecast-kpis__detail">
            Base: {fmt(data.baseIncome)} · Additional: {fmt(totals.additionalTotal)}
          </span>
          <div className="forecast-kpis__meter">
            <div
              className="forecast-kpis__bar"
              role="img"
              aria-label={`Base income is ${Math.round(basePercent)}% of total income`}
            >
              <div className="forecast-kpis__fill forecast-kpis__fill--income" style={{ width: `${totalIncome > 0 ? basePercent : 0}%` }} />
            </div>
            <span className="forecast-kpis__caption">
              {totalIncome > 0
                ? `${basePercent.toFixed(0)}% base · ${(100 - basePercent).toFixed(0)}% additional`
                : 'Add your income to get started'}
            </span>
          </div>
        </CardContent>
      </Card>

      <Card className="forecast-kpis__card">
        <CardContent className="forecast-kpis__content">
          <span className="forecast-kpis__label">Fixed monthly bills</span>
          <span className="forecast-kpis__value forecast-kpis__value--bills">−{fmt(totalBills)}</span>
          <span className="forecast-kpis__detail">{billSummary(data)}</span>
          <div className="forecast-kpis__meter">
            <div
              className="forecast-kpis__bar"
              role="img"
              aria-label={`Bills are ${billsPercent.toFixed(1)}% of income`}
            >
              <div className="forecast-kpis__fill forecast-kpis__fill--bills" style={{ width: `${billsPercent}%` }} />
            </div>
            <span className="forecast-kpis__caption">{billsPercent.toFixed(1)}% of income</span>
          </div>
        </CardContent>
      </Card>

      <Card className={cn('forecast-kpis__card forecast-kpis__card--hero', isNegative && 'forecast-kpis__card--negative')}>
        <CardContent className="forecast-kpis__content">
          <span className="forecast-kpis__label">{isNegative ? 'Monthly shortfall' : 'Unallocated free money'}</span>
          <span className="forecast-kpis__value">
            {isNegative ? '−' : ''}
            {fmt(freeMoney)}
          </span>
          <span className="forecast-kpis__detail">
            {isNegative
              ? 'Your bills are higher than your income'
              : `Per week: ${fmt(perWeek)} · Per day: ${fmt(perDay)}`}
          </span>
          <div className="forecast-kpis__meter">
            <div
              className="forecast-kpis__bar"
              role="img"
              aria-label={`${freePercent.toFixed(1)}% of income is available`}
            >
              <div className="forecast-kpis__fill" style={{ width: `${isNegative ? 0 : freePercent}%` }} />
            </div>
            <span className="forecast-kpis__caption">
              {isNegative ? 'No income left after bills' : `${freePercent.toFixed(1)}% of income available`}
            </span>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
