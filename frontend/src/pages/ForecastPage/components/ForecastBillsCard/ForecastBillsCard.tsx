import { useMemo } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { useCurrency } from '@/context/CurrencyContext'
import { useBillActivity, type Bill, type ForecastData } from '@/api/forecast'
import { cn } from '@/lib/utils'
import { Card, CardHeader, CardTitle, CardDescription, CardAction, CardContent } from '@/components/ui/Card/Card'
import { Input } from '@/components/ui/Input/Input'
import { Button } from '@/components/ui/Button/Button'
import { BillPicker } from './components/BillPicker/BillPicker'
import { isLinked } from './billOptions'
import { describeBillActivity, parseAmount } from '@/pages/ForecastPage/forecastMath'
import type { Fmt, UpdateFn } from '@/pages/ForecastPage/forecastShared'
import { usePayPeriod } from '@/hooks/usePayPeriod'
import './ForecastBillsCard.scss'

interface ForecastBillsCardProps {
  data: ForecastData
  update: UpdateFn
  totalBills: number
  fmt: Fmt
}

export function ForecastBillsCard({ data, update, totalBills, fmt }: Readonly<ForecastBillsCardProps>) {
  const { currencySymbol } = useCurrency()
  const { data: activity } = useBillActivity()
  const today = useMemo(() => new Date(), [])
  const { startDay } = usePayPeriod()

  function addBill() {
    update(d => ({ ...d, bills: [...d.bills, { id: crypto.randomUUID(), name: '', amount: 0 }] }))
  }

  function removeBill(id: string) {
    update(d => ({ ...d, bills: d.bills.filter(b => b.id !== id) }))
  }

  function patchBill(id: string, patch: Partial<Bill>) {
    update(d => ({ ...d, bills: d.bills.map(b => (b.id === id ? { ...b, ...patch } : b)) }))
  }

  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>Monthly bills &amp; subscriptions</CardTitle>
          <CardDescription>Link a bill to a category or brand to see when it last came out.</CardDescription>
        </div>
        <CardAction>
          <Button variant="outline" size="sm" onClick={addBill}>
            <Plus />
            Add bill
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent className="forecast-bills__content">
        {data.bills.length === 0 ? (
          <div className="forecast-bills__empty">No bills added yet. Click "Add bill" to get started.</div>
        ) : (
          <ul className="forecast-bills__list">
            {data.bills.map(bill => {
              // Only linked bills that have been saved have a "last added" date to show.
              const hasActivity = isLinked(bill) && (activity?.has(bill.id) ?? false)
              const lastDate = hasActivity ? (activity?.get(bill.id) ?? null) : null
              const status = hasActivity ? describeBillActivity(lastDate, today, startDay) : null
              return (
                <li key={bill.id} className="forecast-bills__row">
                  <div className="forecast-bills__main">
                    <BillPicker bill={bill} onChange={patch => patchBill(bill.id, patch)} />
                    {status && (
                      <div className="forecast-bills__activity">
                        <span>{status.text}</span>
                        {lastDate && (
                          <span
                            className={cn(
                              'forecast-bills__status',
                              status.addedThisMonth ? 'forecast-bills__status--added' : 'forecast-bills__status--pending',
                            )}
                          >
                            {status.addedThisMonth ? 'Added this month' : 'Not yet this month'}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                  <div className="forecast-bills__amount">
                    <span className="forecast-bills__prefix">{currencySymbol}</span>
                    <Input
                      type="number"
                      min="0"
                      placeholder="0.00"
                      aria-label="Bill amount"
                      value={bill.amount || ''}
                      onChange={e => patchBill(bill.id, { amount: parseAmount(e.target.value) })}
                    />
                  </div>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    className="forecast-bills__delete"
                    onClick={() => removeBill(bill.id)}
                    aria-label="Remove bill"
                  >
                    <Trash2 />
                  </Button>
                </li>
              )
            })}
          </ul>
        )}
        <div className="forecast-bills__total">
          <span>Total bills</span>
          <span className="forecast-bills__total-value">{fmt(totalBills)}</span>
        </div>
      </CardContent>
    </Card>
  )
}
