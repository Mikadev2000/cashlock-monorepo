import { useEffect, useRef } from 'react'
import { useIsFetching, useQueryClient, type QueryClient } from '@tanstack/react-query'
import { format } from 'date-fns'
import { monthStatsOptions, spendingByDayOptions, topGroupsOptions } from '@/api/analytics'
import { infiniteTransactionsOptions } from '@/api/transactions'
import { cachedMonthStartDay } from '@/api/settings'
import { periodEnd, periodKeyFor, periodRange, yearStart } from '@/lib/periods'

// Must match the defaults the pages open with (no filters, current pay period, all accounts)
const TOP_GROUPS_LIMIT = 10

export function prefetchTransactionsPage(queryClient: QueryClient) {
  return queryClient.prefetchInfiniteQuery(infiniteTransactionsOptions({}))
}

export function prefetchAnalyticsOverview(queryClient: QueryClient) {
  const startDay = cachedMonthStartDay(queryClient)
  const { year, month } = periodKeyFor(new Date(), startDay)
  const { from: monthStart, to: monthEnd } = periodRange({ year, month }, startDay)
  const yearFrom = format(yearStart(year, startDay), 'yyyy-MM-dd')
  const yearTo = format(periodEnd({ year, month: 12 }, startDay), 'yyyy-MM-dd')
  const scope = { accountId: null }

  return Promise.all([
    queryClient.prefetchQuery(monthStatsOptions(year, month, scope)),
    queryClient.prefetchQuery(spendingByDayOptions(yearFrom, yearTo, scope)),
    ...(['category', 'subcategory', 'brand'] as const).map(groupBy =>
      queryClient.prefetchQuery(topGroupsOptions(monthStart, monthEnd, groupBy, { ...scope, limit: TOP_GROUPS_LIMIT })),
    ),
  ])
}

/**
 * Once the current page's queries have settled, warm the cache for the Transactions and
 * Analytics pages during browser idle time so navigating there renders immediately.
 * prefetchQuery skips anything already cached and fresh.
 */
export function usePrefetchAppData() {
  const queryClient = useQueryClient()
  const isFetching = useIsFetching()
  const done = useRef(false)

  useEffect(() => {
    if (done.current || isFetching > 0) return

    const run = () => {
      done.current = true
      // prefetchQuery / prefetchInfiniteQuery swallow errors (they never reject), so the
      // results can safely be ignored.
      void prefetchTransactionsPage(queryClient)
      void prefetchAnalyticsOverview(queryClient)
    }

    if ('requestIdleCallback' in window) {
      const id = window.requestIdleCallback(run, { timeout: 2000 })
      return () => window.cancelIdleCallback(id)
    }
    const id = setTimeout(run, 500)
    return () => clearTimeout(id)
  }, [isFetching, queryClient])
}
