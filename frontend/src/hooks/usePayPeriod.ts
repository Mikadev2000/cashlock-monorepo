import { useMemo } from 'react'
import { DEFAULT_SETTINGS, useSettings } from '@/api/settings'
import { periodKeyFor, type PeriodKey } from '@/lib/periods'

export interface PayPeriod {
  /** Day of the month periods start on; 1 (calendar months) until settings load. */
  startDay: number
  /** The period containing today. */
  current: PeriodKey
}

/** The user's month start day and the period that contains today. */
export function usePayPeriod(): PayPeriod {
  const { data } = useSettings()
  const startDay = data?.monthStartDay ?? DEFAULT_SETTINGS.monthStartDay
  const today = new Date().toDateString()
  return useMemo(
    () => ({ startDay, current: periodKeyFor(new Date(today), startDay) }),
    [startDay, today],
  )
}
