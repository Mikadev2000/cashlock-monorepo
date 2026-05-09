import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import client from '@/api/client'

export interface BudgetDto {
  id: string
  categoryId: string
  categoryName: string
  categoryColor: string | null
  categoryIcon: string | null
  amount: number
  rollover: boolean
  rolloverCap: number | null
  startDate: string
  effectiveAmount: number
  spent: number
  remaining: number
  rolloverBalance: number
  percentUsed: number
}

export interface CreateBudgetRequest {
  categoryId: string
  amount: number
  rollover?: boolean
  rolloverCap?: number | null
}

export interface UpdateBudgetRequest {
  amount: number
  rollover: boolean
  rolloverCap: number | null
}

export function useBudgets(year: number, month: number) {
  return useQuery({
    queryKey: ['budgets', year, month],
    queryFn: async () => {
      const { data } = await client.get<BudgetDto[]>('/api/v1/budgets', {
        params: { year, month },
      })
      return data
    },
    staleTime: 60 * 1000,
  })
}

export function useBudgetStatus(
  categoryId: string | null,
  year: number,
  month: number,
) {
  return useQuery({
    queryKey: ['budgets', 'status', categoryId, year, month],
    queryFn: async () => {
      const { data } = await client.get<BudgetDto>('/api/v1/budgets/status', {
        params: { categoryId, year, month },
      })
      return data
    },
    enabled: categoryId !== null,
    staleTime: 0,
    retry: false,
  })
}

function invalidateBudgets(queryClient: ReturnType<typeof useQueryClient>) {
  queryClient.invalidateQueries({ queryKey: ['budgets'] })
}

export function useCreateBudget() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: CreateBudgetRequest) =>
      client.post<BudgetDto>('/api/v1/budgets', payload).then((r) => r.data),
    onSuccess: () => invalidateBudgets(queryClient),
  })
}

export function useUpdateBudget() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...payload }: { id: string } & UpdateBudgetRequest) =>
      client.put<BudgetDto>(`/api/v1/budgets/${id}`, payload).then((r) => r.data),
    onSuccess: () => invalidateBudgets(queryClient),
  })
}

export function useDeleteBudget() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => client.delete(`/api/v1/budgets/${id}`),
    onSuccess: () => invalidateBudgets(queryClient),
  })
}
