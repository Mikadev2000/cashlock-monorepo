import { useQuery } from '@tanstack/react-query'
import { mockTransactions } from '@/mocks/transactions'
import type { Transaction } from '@/types/transaction'

async function fetchTransactions(): Promise<Transaction[]> {
  return new Promise((resolve) => setTimeout(() => resolve(mockTransactions), 300))
}

export function useTransactions() {
  return useQuery({
    queryKey: ['transactions'],
    queryFn: fetchTransactions,
  })
}
