import { useId } from 'react'
import { useCurrency } from '@/context/CurrencyContext'
import type { ForecastData } from '@/api/forecast'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/Card/Card'
import { Input } from '@/components/ui/Input/Input'
import { parseAmount } from './forecastMath'
import type { UpdateFn } from './forecastShared'
import './ForecastIncomeCard.scss'

export function ForecastIncomeCard({ data, update }: Readonly<{ data: ForecastData; update: UpdateFn }>) {
  const { currencySymbol } = useCurrency()
  const baseId = useId()
  const additionalId = useId()

  return (
    <Card>
      <CardHeader>
        <CardTitle>Income streams</CardTitle>
        <CardDescription>Monthly take-home pay. Both feed the totals above.</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="forecast-income__field">
          <label className="forecast-income__label" htmlFor={baseId}>
            Base income (after tax)
          </label>
          <div className="forecast-income__amount">
            <span className="forecast-income__prefix">{currencySymbol}</span>
            <Input
              id={baseId}
              type="number"
              min="0"
              placeholder="0.00"
              value={data.baseIncome || ''}
              onChange={e => update(d => ({ ...d, baseIncome: parseAmount(e.target.value) }))}
            />
          </div>
        </div>
        <div className="forecast-income__field">
          <label className="forecast-income__label" htmlFor={additionalId}>
            Additional income
          </label>
          <div className="forecast-income__amount">
            <span className="forecast-income__prefix">{currencySymbol}</span>
            <Input
              id={additionalId}
              type="number"
              min="0"
              placeholder="0.00"
              value={data.additionalIncome || ''}
              onChange={e => update(d => ({ ...d, additionalIncome: parseAmount(e.target.value) }))}
            />
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
