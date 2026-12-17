import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query'
import client from '@/api/client'
import { getCached, setCached } from '@/lib/queryPersistence'

export interface UserSettings {
  /** Day of the month each budgeting period starts on (1–31). */
  monthStartDay: number
}

export const SETTINGS_KEY = ['settings']

export const DEFAULT_SETTINGS: UserSettings = { monthStartDay: 1 }

/** Month-keyed data (budgets, month stats) covers different dates after a change, so refetch it all. */
function invalidateAllButSettings(queryClient: QueryClient) {
  void queryClient.invalidateQueries({ predicate: q => q.queryKey[0] !== SETTINGS_KEY[0] })
}

export function useSettings() {
  const queryClient = useQueryClient()
  return useQuery({
    queryKey: SETTINGS_KEY,
    queryFn: async () => {
      const { data } = await client.get<UserSettings>('/api/v1/settings')
      const previous = queryClient.getQueryData<UserSettings>(SETTINGS_KEY)
      setCached('settings', data)
      // Changed on another device since the cached copy was saved.
      if (previous && previous.monthStartDay !== data.monthStartDay) invalidateAllButSettings(queryClient)
      return data
    },
    // Cached copy avoids a flash of calendar months before the request returns.
    initialData: () => getCached<UserSettings>('settings'),
    initialDataUpdatedAt: 0,
    staleTime: 5 * 60 * 1000,
  })
}

export function useUpdateSettings() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: UserSettings) =>
      client.put<UserSettings>('/api/v1/settings', payload).then(r => r.data),
    onSuccess: data => {
      setCached('settings', data)
      queryClient.setQueryData(SETTINGS_KEY, data)
      invalidateAllButSettings(queryClient)
    },
  })
}

/** The cached month start day, for code outside React (e.g. prefetching). */
export function cachedMonthStartDay(queryClient: QueryClient): number {
  return queryClient.getQueryData<UserSettings>(SETTINGS_KEY)?.monthStartDay
    ?? getCached<UserSettings>('settings')?.monthStartDay
    ?? DEFAULT_SETTINGS.monthStartDay
}
