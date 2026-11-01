import { useState, useEffect, useMemo, useRef } from 'react'
import { format, subMonths } from 'date-fns'
import { Plus, Trash2 } from 'lucide-react'
import { useCurrency } from '@/context/CurrencyContext'
import { useTotals, useSpendingByCategory } from '@/api/analytics'
import { useForecast, useSaveForecast, type ForecastData } from '@/api/forecast'
import { cn } from '@/lib/utils'
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardAction,
  CardContent,
} from '@/components/ui/Card/Card'
import { Input } from '@/components/ui/Input/Input'
import { Button } from '@/components/ui/Button/Button'
import './ForecastPage.scss'

const LEGACY_STORAGE_KEY = 'cashlock_forecast'
const SAVE_DEBOUNCE_MS = 800
const EMPTY: ForecastData = { baseIncome: 0, additionalIncome: 0, bills: [] }

function loadLegacyData(): ForecastData | null {
  try {
    const raw = localStorage.getItem(LEGACY_STORAGE_KEY)
    if (raw) return JSON.parse(raw) as ForecastData
  } catch {
    // Corrupted storage — ignore
  }
  return null
}

function isEmpty(d: ForecastData) {
  return d.baseIncome === 0 && d.additionalIncome === 0 && d.bills.length === 0
}

export function ForecastPage() {
  const { data: serverData, isLoading } = useForecast()

  if (isLoading || !serverData) {
    return (
      <div className="forecast-page">
        <div className="forecast-page__content">
          <div className="forecast-page__skeleton" />
        </div>
      </div>
    )
  }

  // Migrate legacy localStorage data once, if the server has nothing yet.
  const legacy = isEmpty(serverData) ? loadLegacyData() : null
  return <ForecastEditor initial={legacy ?? serverData} migrated={legacy !== null} />
}

function ForecastEditor({ initial, migrated }: { initial: ForecastData; migrated: boolean }) {
  const { currencySymbol } = useCurrency()
  const { mutate: saveForecast, isPending: saving, isError: saveFailed } = useSaveForecast()
  const [data, setData] = useState<ForecastData>(initial)
  const lastSaved = useRef<string>(JSON.stringify(migrated ? EMPTY : initial))
  const [dirty, setDirty] = useState(migrated)

  // Debounced autosave
  useEffect(() => {
    if (!dirty) return
    const snapshot = JSON.stringify(data)
    if (snapshot === lastSaved.current) return
    const t = setTimeout(() => {
      saveForecast(data, {
        onSuccess: () => {
          lastSaved.current = snapshot
          localStorage.removeItem(LEGACY_STORAGE_KEY)
          if (JSON.stringify(data) === snapshot) setDirty(false)
        },
      })
    }, SAVE_DEBOUNCE_MS)
    return () => clearTimeout(t)
  }, [data, dirty, saveForecast])

  function update(fn: (d: ForecastData) => ForecastData) {
    setData(fn)
    setDirty(true)
  }

  const totalIncome = data.baseIncome + data.additionalIncome
  const totalBills = data.bills.reduce((sum, b) => sum + (b.amount || 0), 0)
  const freeMoney = totalIncome - totalBills
  const isNegative = freeMoney < 0
  const perWeek = freeMoney / 4.33
  const perDay = freeMoney / 30

  function addBill() {
    update(d => ({
      ...d,
      bills: [...d.bills, { id: crypto.randomUUID(), name: '', amount: 0 }],
    }))
  }

  function removeBill(id: string) {
    update(d => ({ ...d, bills: d.bills.filter(b => b.id !== id) }))
  }

  function updateBill(id: string, field: 'name' | 'amount', value: string | number) {
    update(d => ({
      ...d,
      bills: d.bills.map(b => (b.id === id ? { ...b, [field]: value } : b)),
    }))
  }

  const today = useMemo(() => new Date(), [])
  const from = useMemo(() => format(subMonths(today, 3), 'yyyy-MM-dd'), [today])
  const to = useMemo(() => format(today, 'yyyy-MM-dd'), [today])

  const { data: totalsData, isLoading: totalsLoading } = useTotals(from, to, 'EXPENSE')
  const { data: categoryData, isLoading: catLoading } = useSpendingByCategory(from, to, { type: 'EXPENSE' })

  const avgMonthlySpend = totalsData ? totalsData.total / 3 : null
  const difference = avgMonthlySpend !== null ? freeMoney - avgMonthlySpend : null

  const topCategories = useMemo(() => {
    if (!categoryData || categoryData.length === 0) return null
    const sorted = [...categoryData].sort((a, b) => b.total - a.total).slice(0, 8)
    const max = sorted[0]?.total ?? 0
    return sorted.map(c => ({
      name: c.name ?? 'Uncategorised',
      monthlyAvg: c.total / 3,
      barWidth: max > 0 ? (c.total / max) * 100 : 0,
    }))
  }, [categoryData])

  function fmt(n: number) {
    return `${currencySymbol}${Math.abs(n).toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  }

  return (
    <div className="forecast-page">
      <div className="forecast-page__background" aria-hidden="true" />

      <div className="forecast-page__header">
        <h1 className="forecast-page__title">Forecast</h1>
        <p className="forecast-page__subtitle">
          Plan your monthly cash flow and compare it to your actual spending.
        </p>
        <span
          className={cn(
            'forecast-page__save-status',
            saveFailed && 'forecast-page__save-status--error',
          )}
          role="status"
        >
          {saveFailed ? 'Failed to save' : saving || dirty ? 'Saving…' : 'Saved'}
        </span>
      </div>

      <div className="forecast-page__content">
        <div className="forecast-page__grid">

          {/* Income */}
          <Card>
            <CardHeader>
              <CardTitle>Income</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="forecast-page__field">
                <label className="forecast-page__label">Base income (after tax)</label>
                <div className="forecast-page__amount-row">
                  <span className="forecast-page__currency-prefix">{currencySymbol}</span>
                  <Input
                    type="number"
                    min="0"
                    placeholder="0"
                    value={data.baseIncome || ''}
                    onChange={e =>
                      update(d => ({ ...d, baseIncome: parseFloat(e.target.value) || 0 }))
                    }
                  />
                </div>
              </div>
              <div className="forecast-page__field">
                <label className="forecast-page__label">Additional income</label>
                <div className="forecast-page__amount-row">
                  <span className="forecast-page__currency-prefix">{currencySymbol}</span>
                  <Input
                    type="number"
                    min="0"
                    placeholder="0"
                    value={data.additionalIncome || ''}
                    onChange={e =>
                      update(d => ({ ...d, additionalIncome: parseFloat(e.target.value) || 0 }))
                    }
                  />
                </div>
              </div>
              <div className="forecast-page__total-row">
                <span>Total income</span>
                <span className="forecast-page__total-value">{fmt(totalIncome)}</span>
              </div>
            </CardContent>
          </Card>

          {/* Bills */}
          <Card>
            <CardHeader>
              <CardTitle>Monthly Bills</CardTitle>
              <CardAction>
                <Button variant="outline" size="sm" onClick={addBill}>
                  <Plus />
                  Add bill
                </Button>
              </CardAction>
            </CardHeader>
            <CardContent>
              {data.bills.length === 0 ? (
                <div className="forecast-page__bills-empty">
                  No bills added yet. Click "Add bill" to get started.
                </div>
              ) : (
                <div className="forecast-page__bills-list">
                  {data.bills.map(bill => (
                    <div key={bill.id} className="forecast-page__bill-row">
                      <Input
                        placeholder="e.g. Rent"
                        value={bill.name}
                        onChange={e => updateBill(bill.id, 'name', e.target.value)}
                        className="forecast-page__bill-name"
                      />
                      <div className="forecast-page__amount-row forecast-page__bill-amount">
                        <span className="forecast-page__currency-prefix">{currencySymbol}</span>
                        <Input
                          type="number"
                          min="0"
                          placeholder="0"
                          value={bill.amount || ''}
                          onChange={e =>
                            updateBill(bill.id, 'amount', parseFloat(e.target.value) || 0)
                          }
                        />
                      </div>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        className="forecast-page__bill-delete"
                        onClick={() => removeBill(bill.id)}
                        aria-label="Remove bill"
                      >
                        <Trash2 />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
              <div className="forecast-page__total-row">
                <span>Total bills</span>
                <span className="forecast-page__total-value">{fmt(totalBills)}</span>
              </div>
            </CardContent>
          </Card>

          {/* Summary */}
          <div className="forecast-page__full-width">
            <Card>
              <CardHeader>
                <CardTitle>Monthly Forecast</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="forecast-page__summary">
                  <div className="forecast-page__summary-row">
                    <span className="forecast-page__summary-label">Total income</span>
                    <span className="forecast-page__summary-amount">{fmt(totalIncome)}</span>
                  </div>
                  <div className="forecast-page__summary-row">
                    <span className="forecast-page__summary-label">Total bills</span>
                    <span className="forecast-page__summary-amount">−{fmt(totalBills)}</span>
                  </div>
                  <div className="forecast-page__summary-divider" />
                  <div
                    className={cn(
                      'forecast-page__free-money',
                      isNegative && 'forecast-page__free-money--negative',
                    )}
                  >
                    <span className="forecast-page__free-money-label">
                      {isNegative ? 'Monthly shortfall' : 'Free money'}
                    </span>
                    <span className="forecast-page__free-money-value">
                      {isNegative ? '−' : ''}
                      {fmt(freeMoney)}
                    </span>
                  </div>
                  {!isNegative && freeMoney > 0 && (
                    <div className="forecast-page__helpers">
                      <div className="forecast-page__helper">
                        <span className="forecast-page__helper-label">Per week</span>
                        <span className="forecast-page__helper-value">{fmt(perWeek)}</span>
                      </div>
                      <div className="forecast-page__helper">
                        <span className="forecast-page__helper-label">Per day</span>
                        <span className="forecast-page__helper-value">{fmt(perDay)}</span>
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Reality Check */}
          <div className="forecast-page__full-width">
            <Card>
              <CardHeader>
                <CardTitle>Reality Check</CardTitle>
                <CardDescription>3-month average from your transaction history</CardDescription>
              </CardHeader>
              <CardContent>
                {totalsLoading ? (
                  <div className="forecast-page__skeleton" />
                ) : (
                  <div className="forecast-page__reality">
                    <div className="forecast-page__reality-comparison">
                      <div className="forecast-page__reality-col">
                        <span className="forecast-page__reality-col-label">
                          Forecast free money
                        </span>
                        <span
                          className={cn(
                            'forecast-page__reality-col-value',
                            isNegative
                              ? 'forecast-page__reality-col-value--negative'
                              : 'forecast-page__reality-col-value--positive',
                          )}
                        >
                          {isNegative ? '−' : ''}{fmt(freeMoney)}
                        </span>
                      </div>
                      <div className="forecast-page__reality-col">
                        <span className="forecast-page__reality-col-label">
                          Actual avg monthly spend
                        </span>
                        <span className="forecast-page__reality-col-value">
                          {avgMonthlySpend !== null ? fmt(avgMonthlySpend) : '—'}
                        </span>
                      </div>
                      {difference !== null && (
                        <div className="forecast-page__reality-col">
                          <span className="forecast-page__reality-col-label">Difference</span>
                          <span
                            className={cn(
                              'forecast-page__reality-col-value',
                              difference >= 0
                                ? 'forecast-page__reality-col-value--positive'
                                : 'forecast-page__reality-col-value--negative',
                            )}
                          >
                            {difference >= 0 ? '+' : '−'}{fmt(difference)}
                          </span>
                        </div>
                      )}
                    </div>

                    {catLoading ? (
                      <div className="forecast-page__skeleton" />
                    ) : topCategories ? (
                      <div className="forecast-page__categories">
                        <h3 className="forecast-page__categories-title">
                          Top spending by category (monthly avg)
                        </h3>
                        <div className="forecast-page__categories-list">
                          {topCategories.map(cat => (
                            <div key={cat.name} className="forecast-page__category-row">
                              <span className="forecast-page__category-name">{cat.name}</span>
                              <div className="forecast-page__category-bar-track">
                                <div
                                  className="forecast-page__category-bar-fill"
                                  style={{ width: `${cat.barWidth}%` }}
                                />
                              </div>
                              <span className="forecast-page__category-amount">
                                {fmt(cat.monthlyAvg)}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : null}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

        </div>
      </div>
    </div>
  )
}
