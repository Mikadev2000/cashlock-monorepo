import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import client from '@/api/client'
import type { Transaction, TransactionType } from '@/types/transaction'

interface SpringPage<T> {
  content: T[]
  totalElements: number
  totalPages: number
  number: number
  size: number
}

async function fetchTransactions(): Promise<Transaction[]> {
  const { data } = await client.get<SpringPage<Transaction>>('/api/v1/transactions')
  return data.content
}

export function useTransactions() {
  return useQuery({
    queryKey: ['transactions'],
    queryFn: fetchTransactions,
  })
}

interface CreateTransactionRequest {
  client_uuid: string
  amount: number
  date: string
  type: TransactionType
  categoryName: string | null
  subcategoryName: string | null
  brandName: string | null
  locationName: string | null
  cardName: string | null
  toCardName: string | null
  description: string | null
  currency: string
}

async function addTransaction(payload: CreateTransactionRequest): Promise<Transaction> {
  const { data } = await client.post<Transaction>('/api/v1/transactions', payload)
  return data
}

export function useAddTransaction() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: addTransaction,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['transactions'] }),
  })
}

interface UpdateTransactionRequest {
  id: string
  amount: number
  date: string
  type: TransactionType
  categoryName: string | null
  subcategoryName: string | null
  brandName: string | null
  locationName: string | null
  cardName: string | null
  toCardName: string | null
  description: string | null
  currency: string
}

async function updateTransaction({ id, ...payload }: UpdateTransactionRequest): Promise<Transaction> {
  const { data } = await client.put<Transaction>(`/api/v1/transactions/${id}`, payload)
  return data
}

export function useUpdateTransaction() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: updateTransaction,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['transactions'] }),
  })
}

export function useDeleteTransaction() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => client.delete(`/api/v1/transactions/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['transactions'] }),
  })
}
