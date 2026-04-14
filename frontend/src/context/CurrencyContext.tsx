import { createContext, useContext, useState } from 'react'

// eslint-disable-next-line react-refresh/only-export-components
export const SUPPORTED_CURRENCIES = ['USD', 'EUR', 'GBP', 'JPY', 'AUD'] as const
export type SupportedCurrency = (typeof SUPPORTED_CURRENCIES)[number]

const CURRENCY_SYMBOLS: Record<SupportedCurrency, string> = {
  USD: '$',
  EUR: '€',
  GBP: '£',
  JPY: '¥',
  AUD: 'A$',
}

interface CurrencyContextValue {
  currency: SupportedCurrency
  setCurrency: (currency: SupportedCurrency) => void
  currencySymbol: string
}

const CurrencyContext = createContext<CurrencyContextValue | null>(null)

export function CurrencyProvider({ children }: { children: React.ReactNode }) {
  const [currency, setCurrencyState] = useState<SupportedCurrency>(
    () => (localStorage.getItem('currency') as SupportedCurrency) ?? 'GBP',
  )

  function setCurrency(next: SupportedCurrency) {
    setCurrencyState(next)
    localStorage.setItem('currency', next)
  }

  return (
    <CurrencyContext.Provider value={{ currency, setCurrency, currencySymbol: CURRENCY_SYMBOLS[currency] }}>
      {children}
    </CurrencyContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useCurrency() {
  const ctx = useContext(CurrencyContext)
  if (!ctx) throw new Error('useCurrency must be used within CurrencyProvider')
  return ctx
}
