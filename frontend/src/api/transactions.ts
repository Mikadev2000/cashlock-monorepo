import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { mockTransactions } from '@/mocks/transactions'
import client from '@/api/client'
import type { Transaction, TransactionType } from '@/types/transaction'

async function fetchTransactions(): Promise<Transaction[]> {
  return new Promise((resolve) => setTimeout(() => resolve(mockTransactions), 300))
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
  locationName: null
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
