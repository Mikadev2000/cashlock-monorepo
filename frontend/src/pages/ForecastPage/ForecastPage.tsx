import { useState, useEffect, useRef } from 'react'
import { useForecast, useSaveForecast, type ForecastData } from '@/api/forecast'
import { cn } from '@/lib/utils'
import { computeForecast } from './forecastMath'
import { useFormatMoney, type UpdateFn } from './forecastShared'
import { ForecastKpis } from './components/ForecastKpis/ForecastKpis'
import { ForecastIncomeCard } from './components/ForecastIncomeCard/ForecastIncomeCard'
import { ForecastBillsCard } from './components/ForecastBillsCard/ForecastBillsCard'
import { ForecastRealityCard } from './components/ForecastRealityCard/ForecastRealityCard'
import { Stack } from '@/components/layout/Stack/Stack'
import { StackItem } from '@/components/layout/Stack/Stack.components'
import './ForecastPage.scss'

const LEGACY_STORAGE_KEY = 'cashlock_forecast'
const SAVE_DEBOUNCE_MS = 800
const EMPTY: ForecastData = { baseIncome: 0, additionalIncome: 0, incomes: [], bills: [] }

function loadLegacyData(): ForecastData | null {
  try {
    const raw = localStorage.getItem(LEGACY_STORAGE_KEY)
    if (raw) return { ...EMPTY, ...(JSON.parse(raw) as Partial<ForecastData>) }
  } catch {
    // Corrupted storage — ignore
  }
  return null
}

function isEmpty(d: ForecastData) {
  return d.baseIncome === 0 && d.additionalIncome === 0 && d.incomes.length === 0 && d.bills.length === 0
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

  let saveState: 'saved' | 'saving' | 'error' = 'saved'
  if (saveFailed) saveState = 'error'
  else if (saving || dirty) saveState = 'saving'
  const saveLabel = { saved: 'Saved', saving: 'Saving…', error: 'Failed to save' }[saveState]

  return (
    <Stack direction="column" gap={0} className="forecast-page">
      <div className="forecast-page__background" aria-hidden="true" />

      <Stack direction="column" gap="var(--cl-size-space-1)" className="forecast-page__header">
        <div className="forecast-page__title-row">
          <h1 className="forecast-page__title">Forecast</h1>
          <span
            className={cn('forecast-page__save-status', `forecast-page__save-status--${saveState}`)}
            role="status"
          >
            {saveLabel}
          </span>
        </div>
        <p className="forecast-page__subtitle">
          Plan your monthly cash flow, forecast your free money, and compare it to your actual spending.
        </p>
      </Stack>

      <StackItem className="forecast-page__content">
        <div className="forecast-page__sections">
          <ForecastKpis data={data} totals={totals} fmt={fmt} />
          <div className="forecast-page__split">
            <ForecastIncomeCard data={data} update={update} />
            <ForecastBillsCard data={data} update={update} totalBills={totals.totalBills} fmt={fmt} />
          </div>
          <ForecastRealityCard freeMoney={totals.freeMoney} isNegative={totals.isNegative} fmt={fmt} />
        </div>
      </StackItem>
    </Stack>
  )
}
