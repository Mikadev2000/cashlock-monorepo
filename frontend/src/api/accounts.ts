import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import client from '@/api/client'
import type { AccountType } from '@/api/reference'

export type AccountBudgetType = 'SPENDING_LIMIT' | 'SAVINGS_TARGET'
export type AccountBudgetPeriod = 'WEEKLY' | 'MONTHLY'

export interface AccountBudgetDto {
  id: string
  accountId: string
  accountName: string
  accountType: AccountType
  amount: number
  budgetType: AccountBudgetType
  period: AccountBudgetPeriod
  startDate: string
  progress: number
  remaining: number
  percentUsed: number
}

export interface CreateAccountBudgetRequest {
  accountId: string
  amount: number
  budgetType: AccountBudgetType
  period: AccountBudgetPeriod
}

export interface UpdateAccountBudgetRequest {
  amount: number
  budgetType: AccountBudgetType
  period: AccountBudgetPeriod
}

export interface SavingsRate {
  incomeTotal: number
  savingsTotal: number
  savingsRate: number
}

export interface BalancePoint {
  date: string
  balance: number
}

export function useAccountBudgets(year: number, month: number) {
  return useQuery({
    queryKey: ['account-budgets', year, month],
    queryFn: async () => {
      const { data } = await client.get<AccountBudgetDto[]>('/api/v1/account-budgets', {
        params: { year, month },
      })
      return data
    },
    staleTime: 60 * 1000,
  })
}

export function useCreateAccountBudget() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: CreateAccountBudgetRequest) =>
      client.post<AccountBudgetDto>('/api/v1/account-budgets', payload).then(r => r.data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['account-budgets'] }),
  })
}

export function useUpdateAccountBudget() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...payload }: { id: string } & UpdateAccountBudgetRequest) =>
      client.put<AccountBudgetDto>(`/api/v1/account-budgets/${id}`, payload).then(r => r.data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['account-budgets'] }),
  })
}

export function useDeleteAccountBudget() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => client.delete(`/api/v1/account-budgets/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['account-budgets'] }),
  })
}

export function useSavingsRate(year: number, month: number) {
  return useQuery({
    queryKey: ['analytics', 'savings-rate', year, month],
    queryFn: async () => {
      const { data } = await client.get<SavingsRate>('/api/v1/analytics/savings-rate', {
        params: { year, month },
      })
      return data
    },
    staleTime: 60 * 1000,
  })
}

export function useAccountBalanceHistory(accountId: string | null, from: string, to: string) {
  return useQuery({
    queryKey: ['analytics', 'account-balance-history', accountId, from, to],
    queryFn: async () => {
      const { data } = await client.get<BalancePoint[]>(
        `/api/v1/analytics/accounts/${accountId}/balance-history`,
        { params: { from, to } },
      )
      return data
    },
    enabled: !!accountId,
    staleTime: 60 * 1000,
  })
}
