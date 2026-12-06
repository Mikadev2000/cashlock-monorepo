import type { ForecastData } from '@/api/forecast'

export function parseAmount(value: string): number {
  return Number.parseFloat(value) || 0
}

export function computeForecast(data: ForecastData) {
  const totalIncome = data.baseIncome + data.additionalIncome
  const totalBills = data.bills.reduce((sum, b) => sum + (b.amount || 0), 0)
  const freeMoney = totalIncome - totalBills
  return {
    totalIncome,
    totalBills,
    freeMoney,
    isNegative: freeMoney < 0,
    perWeek: freeMoney / 4.33,
    perDay: freeMoney / 30,
  }
}
