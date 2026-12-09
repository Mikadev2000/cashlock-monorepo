import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import client from '@/api/client'

export interface Bill {
  id: string
  name: string
  amount: number
  /** At most one of these is set; none means a custom-named bill. */
  categoryId?: string | null
  subcategoryId?: string | null
  brandId?: string | null
}

/** An extra named income stream, on top of base and additional income. */
export interface Income {
  id: string
  name: string
  amount: number
}

export interface BillActivity {
  billId: string
  /** YYYY-MM-DD of the newest matching expense, or null if there isn't one yet. */
  lastDate: string | null
}

export interface ForecastData {
  baseIncome: number
  additionalIncome: number
  incomes: Income[]
  bills: Bill[]
}

export function useForecast() {
  return useQuery({
    queryKey: ['forecast'],
    queryFn: async () => {
      const { data } = await client.get<ForecastData>('/api/v1/forecast')
      return data
    },
    staleTime: Infinity,
  })
}

export function useSaveForecast() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: ForecastData) =>
      client.put<ForecastData>('/api/v1/forecast', payload).then(r => r.data),
    onSuccess: data => {
      queryClient.setQueryData(['forecast'], data)
      // Links may have changed, so the "last added" dates are stale.
      void queryClient.invalidateQueries({ queryKey: BILL_ACTIVITY_KEY })
    },
  })
}

const BILL_ACTIVITY_KEY = ['forecast-bill-activity']

/** Newest matching transaction per linked bill, keyed by bill id. */
export function useBillActivity() {
  return useQuery({
    queryKey: BILL_ACTIVITY_KEY,
    queryFn: async () => {
      const { data } = await client.get<BillActivity[]>('/api/v1/forecast/bill-activity')
      return new Map(data.map(a => [a.billId, a.lastDate]))
    },
    staleTime: 60 * 1000,
  })
}
