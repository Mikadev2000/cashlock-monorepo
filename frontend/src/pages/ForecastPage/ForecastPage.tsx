import { useState, useEffect, useId, useMemo, useRef } from 'react'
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
import { computeForecast, parseAmount } from './forecastMath'
import { Stack } from '@/components/layout/Stack/Stack'
import { StackItem } from '@/components/layout/Stack/Stack.components'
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
      <Stack direction="column" gap={0} className="forecast-page">
        <StackItem className="forecast-page__content">
          <div className="forecast-page__skeleton" />
        </StackItem>
      </Stack>
    )
  }

  // Migrate legacy localStorage data once, if the server has nothing yet.
  const legacy = isEmpty(serverData) ? loadLegacyData() : null
  return <ForecastEditor initial={legacy ?? serverData} migrated={legacy !== null} />
}

type Fmt = (n: number) => string
type UpdateFn = (fn: (d: ForecastData) => ForecastData) => void

function useFormatMoney(): Fmt {
  const { currencySymbol } = useCurrency()
  return n =>
    `${currencySymbol}${Math.abs(n).toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

/** Debounced autosave of the editor state to the server. */
function useForecastAutosave(
  data: ForecastData,
  dirty: boolean,
  setDirty: (dirty: boolean) => void,
  initial: ForecastData,
  migrated: boolean,
) {
  const { mutate: saveForecast, isPending: saving, isError: saveFailed } = useSaveForecast()
  const lastSaved = useRef<string>(JSON.stringify(migrated ? EMPTY : initial))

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
  }, [data, dirty, saveForecast, setDirty])

  return { saving, saveFailed }
}

function ForecastEditor({ initial, migrated }: { initial: ForecastData; migrated: boolean }) {
  const fmt = useFormatMoney()
  const [data, setData] = useState<ForecastData>(initial)
  const [dirty, setDirty] = useState(migrated)
  const { saving, saveFailed } = useForecastAutosave(data, dirty, setDirty, initial, migrated)

  const update: UpdateFn = fn => {
    setData(fn)
    setDirty(true)
  }

  const totals = computeForecast(data)

  let saveStatus = 'Saved'
  if (saveFailed) saveStatus = 'Failed to save'
  else if (saving || dirty) saveStatus = 'Saving…'

  return (
    <Stack direction="column" gap={0} className="forecast-page">
      <div className="forecast-page__background" aria-hidden="true" />

      <Stack direction="column" gap="var(--cl-size-space-1)" className="forecast-page__header">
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
          {saveStatus}
        </span>
      </Stack>

      <StackItem className="forecast-page__content">
        <div className="forecast-page__grid">
          <IncomeCard data={data} update={update} totalIncome={totals.totalIncome} fmt={fmt} />
          <BillsCard data={data} update={update} totalBills={totals.totalBills} fmt={fmt} />
          <div className="forecast-page__full-width">
            <SummaryCard totals={totals} fmt={fmt} />
          </div>
          <div className="forecast-page__full-width">
            <RealityCheckCard freeMoney={totals.freeMoney} isNegative={totals.isNegative} fmt={fmt} />
          </div>
        </div>
      </StackItem>
    </Stack>
  )
}

function IncomeCard({
  data,
  update,
  totalIncome,
  fmt,
}: Readonly<{ data: ForecastData; update: UpdateFn; totalIncome: number; fmt: Fmt }>) {
  const { currencySymbol } = useCurrency()
  const baseId = useId()
  const additionalId = useId()

  return (
    <Card>
      <CardHeader>
        <CardTitle>Income</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="forecast-page__field">
          <label className="forecast-page__label" htmlFor={baseId}>
            Base income (after tax)
          </label>
          <div className="forecast-page__amount-row">
            <span className="forecast-page__currency-prefix">{currencySymbol}</span>
            <Input
              id={baseId}
              type="number"
              min="0"
              placeholder="0"
              value={data.baseIncome || ''}
              onChange={e => update(d => ({ ...d, baseIncome: parseAmount(e.target.value) }))}
            />
          </div>
        </div>
        <div className="forecast-page__field">
          <label className="forecast-page__label" htmlFor={additionalId}>
            Additional income
          </label>
          <div className="forecast-page__amount-row">
            <span className="forecast-page__currency-prefix">{currencySymbol}</span>
            <Input
              id={additionalId}
              type="number"
              min="0"
              placeholder="0"
              value={data.additionalIncome || ''}
              onChange={e => update(d => ({ ...d, additionalIncome: parseAmount(e.target.value) }))}
            />
          </div>
        </div>
        <div className="forecast-page__total-row">
          <span>Total income</span>
          <span className="forecast-page__total-value">{fmt(totalIncome)}</span>
        </div>
      </CardContent>
    </Card>
  )
}

function BillsCard({
  data,
  update,
  totalBills,
  fmt,
}: Readonly<{ data: ForecastData; update: UpdateFn; totalBills: number; fmt: Fmt }>) {
  const { currencySymbol } = useCurrency()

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

  return (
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
                  aria-label="Bill name"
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
                    aria-label="Bill amount"
                    value={bill.amount || ''}
                    onChange={e => updateBill(bill.id, 'amount', parseAmount(e.target.value))}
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
  )
}

function SummaryCard({
  totals,
  fmt,
}: Readonly<{ totals: ReturnType<typeof computeForecast>; fmt: Fmt }>) {
  const { totalIncome, totalBills, freeMoney, isNegative, perWeek, perDay } = totals

  return (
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
          {freeMoney > 0 && (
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
  )
}

function RealityCheckCard({
  freeMoney,
  isNegative,
  fmt,
}: Readonly<{ freeMoney: number; isNegative: boolean; fmt: Fmt }>) {
  const today = useMemo(() => new Date(), [])
  const from = useMemo(() => format(subMonths(today, 3), 'yyyy-MM-dd'), [today])
  const to = useMemo(() => format(today, 'yyyy-MM-dd'), [today])

  const { data: totalsData, isLoading: totalsLoading } = useTotals(from, to, 'EXPENSE')
  // Fetched here (not in CategoryBreakdown) so both queries start in parallel
  const { data: categoryData, isLoading: categoriesLoading } = useSpendingByCategory(from, to, {
    type: 'EXPENSE',
  })

  const avgMonthlySpend = totalsData ? totalsData.total / 3 : null
  const difference = avgMonthlySpend === null ? null : freeMoney - avgMonthlySpend

  return (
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
            <RealityComparison
              freeMoney={freeMoney}
              isNegative={isNegative}
              avgMonthlySpend={avgMonthlySpend}
              difference={difference}
              fmt={fmt}
            />

            <CategoryBreakdown categories={categoryData} loading={categoriesLoading} fmt={fmt} />
          </div>
        )}
      </CardContent>
    </Card>
  )
}

function RealityComparison({
  freeMoney,
  isNegative,
  avgMonthlySpend,
  difference,
  fmt,
}: Readonly<{
  freeMoney: number
  isNegative: boolean
  avgMonthlySpend: number | null
  difference: number | null
  fmt: Fmt
}>) {
  return (
    <div className="forecast-page__reality-comparison">
      <div className="forecast-page__reality-col">
        <span className="forecast-page__reality-col-label">Forecast free money</span>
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
        <span className="forecast-page__reality-col-label">Actual avg monthly spend</span>
        <span className="forecast-page__reality-col-value">
          {avgMonthlySpend === null ? '—' : fmt(avgMonthlySpend)}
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
  )
}

type CategorySpend = NonNullable<ReturnType<typeof useSpendingByCategory>['data']>

function CategoryBreakdown({
  categories,
  loading,
  fmt,
}: Readonly<{ categories: CategorySpend | undefined; loading: boolean; fmt: Fmt }>) {
  const topCategories = useMemo(() => {
    if (!categories || categories.length === 0) return null
    const sorted = [...categories].sort((a, b) => b.total - a.total).slice(0, 8)
    const max = sorted[0]?.total ?? 0
    return sorted.map(c => ({
      name: c.name ?? 'Uncategorised',
      monthlyAvg: c.total / 3,
      barWidth: max > 0 ? (c.total / max) * 100 : 0,
    }))
  }, [categories])

  if (loading) return <div className="forecast-page__skeleton" />
  if (!topCategories) return null

  return (
    <div className="forecast-page__categories">
      <h3 className="forecast-page__categories-title">Top spending by category (monthly avg)</h3>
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
            <span className="forecast-page__category-amount">{fmt(cat.monthlyAvg)}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
