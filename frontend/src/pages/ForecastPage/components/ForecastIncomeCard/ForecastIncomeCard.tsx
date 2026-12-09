import { useId } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { useCurrency } from '@/context/CurrencyContext'
import type { ForecastData, Income } from '@/api/forecast'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/Card/Card'
import { Input } from '@/components/ui/Input/Input'
import { Button } from '@/components/ui/Button/Button'
import { parseAmount } from '@/pages/ForecastPage/forecastMath'
import type { UpdateFn } from '@/pages/ForecastPage/forecastShared'
import './ForecastIncomeCard.scss'

export function ForecastIncomeCard({ data, update }: Readonly<{ data: ForecastData; update: UpdateFn }>) {
  const { currencySymbol } = useCurrency()
  const baseId = useId()
  const additionalId = useId()

  function addIncome() {
    update(d => ({ ...d, incomes: [...d.incomes, { id: crypto.randomUUID(), name: '', amount: 0 }] }))
  }

  function removeIncome(id: string) {
    update(d => ({ ...d, incomes: d.incomes.filter(i => i.id !== id) }))
  }

  function patchIncome(id: string, patch: Partial<Income>) {
    update(d => ({ ...d, incomes: d.incomes.map(i => (i.id === id ? { ...i, ...patch } : i)) }))
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Income streams</CardTitle>
        <CardDescription>Monthly take-home pay. Everything here feeds the totals above.</CardDescription>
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

        {data.incomes.map(income => (
          <div key={income.id} className="forecast-income__stream">
            <Input
              type="text"
              maxLength={100}
              placeholder="Income name"
              aria-label="Income name"
              value={income.name}
              onChange={e => patchIncome(income.id, { name: e.target.value })}
            />
            <div className="forecast-income__amount">
              <span className="forecast-income__prefix">{currencySymbol}</span>
              <Input
                type="number"
                min="0"
                placeholder="0.00"
                aria-label="Income amount"
                value={income.amount || ''}
                onChange={e => patchIncome(income.id, { amount: parseAmount(e.target.value) })}
              />
            </div>
            <Button
              variant="ghost"
              size="icon-sm"
              className="forecast-income__delete"
              onClick={() => removeIncome(income.id)}
              aria-label="Remove income"
            >
              <Trash2 />
            </Button>
          </div>
        ))}

        <Button variant="outline" size="sm" className="forecast-income__add" onClick={addIncome}>
          <Plus />
          Add income
        </Button>
      </CardContent>
    </Card>
  )
}
