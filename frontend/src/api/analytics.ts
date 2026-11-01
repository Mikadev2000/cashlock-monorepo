import { queryOptions, useQuery } from '@tanstack/react-query'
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

export interface YearSum {
  year: number
  total: number
}

export interface Insights {
  totalIncome: number
  totalExpense: number
  net: number
  topCategories: GroupSum[]
  topBrands: GroupSum[]
  yearlyTrend: YearSum[]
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

export function spendingByDayOptions(from: string, to: string, opts?: ScopeOpts) {
  return queryOptions({
    queryKey: ['analytics', 'spending-by-day', from, to, opts?.type ?? 'EXPENSE', opts?.cardId ?? null, opts?.accountId ?? null],
    queryFn: async () => {
      const { data } = await client.get<DaySum[]>('/api/v1/analytics/spending-by-day', {
        params: buildParams({ from, to }, opts),
      })
      return data
    },
  })
}

export function useSpendingByDay(
  from: string, to: string, opts?: ScopeOpts,
  queryOpts?: { enabled?: boolean },
) {
  return useQuery({
    ...spendingByDayOptions(from, to, opts),
    enabled: queryOpts?.enabled,
  })
}

export function spendingByCategoryOptions(from: string, to: string, opts?: ScopeOpts) {
  return queryOptions({
    queryKey: ['analytics', 'spending-by-category', from, to, opts?.type ?? 'EXPENSE', opts?.cardId ?? null, opts?.accountId ?? null],
    queryFn: async () => {
      const { data } = await client.get<GroupSum[]>('/api/v1/analytics/spending-by-category', {
        params: buildParams({ from, to }, opts),
      })
      return data
    },
  })
}

export function useSpendingByCategory(from: string, to: string, opts?: ScopeOpts) {
  return useQuery(spendingByCategoryOptions(from, to, opts))
}

export function topGroupsOptions(
  from: string, to: string, groupBy: GroupBy,
  opts?: ScopeOpts & { limit?: number },
) {
  return queryOptions({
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

export function useTopGroups(
  from: string, to: string, groupBy: GroupBy,
  opts?: ScopeOpts & { limit?: number },
  queryOpts?: { enabled?: boolean },
) {
  return useQuery({
    ...topGroupsOptions(from, to, groupBy, opts),
    enabled: queryOpts?.enabled,
  })
}

export function monthStatsOptions(year: number, month: number, opts?: ScopeOpts) {
  return queryOptions({
    queryKey: ['analytics', 'month-stats', year, month, opts?.type ?? 'EXPENSE', opts?.cardId ?? null, opts?.accountId ?? null],
    queryFn: async () => {
      const { data } = await client.get<MonthStats>('/api/v1/analytics/month-stats', {
        params: buildParams({ year, month }, opts),
      })
      return data
    },
  })
}

export function useMonthStats(year: number, month: number, opts?: ScopeOpts) {
  return useQuery(monthStatsOptions(year, month, opts))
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

export function useInsights(
  opts?: { cardId?: string | null; accountId?: string | null },
  queryOpts?: { enabled?: boolean },
) {
  return useQuery({
    queryKey: ['analytics', 'insights', opts?.cardId ?? null, opts?.accountId ?? null],
    queryFn: async () => {
      const { data } = await client.get<Insights>('/api/v1/analytics/insights', {
        params: buildParams({}, opts),
      })
      return data
    },
    enabled: queryOpts?.enabled,
  })
}
