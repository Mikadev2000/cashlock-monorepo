import { useCurrency } from '@/context/CurrencyContext'
import type { ForecastData } from '@/api/forecast'

export type Fmt = (n: number) => string
export type UpdateFn = (fn: (d: ForecastData) => ForecastData) => void

/** Formats an amount with the user's currency symbol. Sign is dropped; callers add − or + themselves. */
export function useFormatMoney(): Fmt {
  const { currencySymbol } = useCurrency()
  return n =>
    `${currencySymbol}${Math.abs(n).toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}
