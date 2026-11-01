import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import client from '@/api/client'

export interface Bill {
  id: string
  name: string
  amount: number
}

export interface ForecastData {
  baseIncome: number
  additionalIncome: number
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
    },
  })
}
