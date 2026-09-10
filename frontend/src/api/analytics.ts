import { useQuery } from '@tanstack/react-query'
import client from '@/api/client'
import type { TransactionType } from '@/types/transaction'

export interface DaySum {
  date: string // YYYY-MM-DD
  total: number
}

export interface GroupSum {
  id: string | null
  name: string | null
  total: number
}

export interface MonthStats {
  total: number
  prevMonthTotal: number
  yearTotal: number
  prevYearSamePeriodTotal: number
  biggestAmount: number | null
  biggestLabel: string | null
}

export interface Totals {
  total: number
}

export type GroupBy = 'category' | 'subcategory' | 'brand' | 'card'

interface ScopeOpts {
  type?: TransactionType
  cardId?: string | null
  accountId?: string | null
}

function buildParams(extra: Record<string, unknown>, opts?: ScopeOpts) {
  const params: Record<string, unknown> = { ...extra }
  if (opts?.type) params.type = opts.type
  if (opts?.cardId) params.cardId = opts.cardId
  if (opts?.accountId) params.accountId = opts.accountId
  return params
}

export function useSpendingByDay(from: string, to: string, opts?: ScopeOpts) {
  return useQuery({
    queryKey: ['analytics', 'spending-by-day', from, to, opts?.type ?? 'EXPENSE', opts?.cardId ?? null, opts?.accountId ?? null],
    queryFn: async () => {
      const { data } = await client.get<DaySum[]>('/api/v1/analytics/spending-by-day', {
        params: buildParams({ from, to }, opts),
      })
      return data
    },
  })
}

export function useSpendingByCategory(from: string, to: string, opts?: ScopeOpts) {
  return useQuery({
    queryKey: ['analytics', 'spending-by-category', from, to, opts?.type ?? 'EXPENSE', opts?.cardId ?? null, opts?.accountId ?? null],
    queryFn: async () => {
      const { data } = await client.get<GroupSum[]>('/api/v1/analytics/spending-by-category', {
        params: buildParams({ from, to }, opts),
      })
      return data
    },
  })
}

export function useTopGroups(from: string, to: string, groupBy: GroupBy, opts?: ScopeOpts & { limit?: number }) {
  return useQuery({
    queryKey: [
      'analytics', 'top-groups', from, to, groupBy,
      opts?.type ?? 'EXPENSE', opts?.cardId ?? null, opts?.limit ?? 10, opts?.accountId ?? null,
    ],
    queryFn: async () => {
      const { data } = await client.get<GroupSum[]>('/api/v1/analytics/top-groups', {
        params: buildParams({ from, to, groupBy, limit: opts?.limit ?? 10 }, opts),
      })
      return data
    },
  })
}

export function useMonthStats(year: number, month: number, opts?: ScopeOpts) {
  return useQuery({
    queryKey: ['analytics', 'month-stats', year, month, opts?.type ?? 'EXPENSE', opts?.cardId ?? null, opts?.accountId ?? null],
    queryFn: async () => {
      const { data } = await client.get<MonthStats>('/api/v1/analytics/month-stats', {
        params: buildParams({ year, month }, opts),
      })
      return data
    },
  })
}

export function useTotals(from: string, to: string, type: TransactionType, opts?: { cardId?: string | null; accountId?: string | null }) {
  return useQuery({
    queryKey: ['analytics', 'totals', from, to, type, opts?.cardId ?? null, opts?.accountId ?? null],
    queryFn: async () => {
      const { data } = await client.get<Totals>('/api/v1/analytics/totals', {
        params: buildParams({ from, to }, { type, cardId: opts?.cardId, accountId: opts?.accountId }),
      })
      return data
    },
  })
}
