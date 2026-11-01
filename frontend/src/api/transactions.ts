import { infiniteQueryOptions, useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import client from '@/api/client'
import type { Transaction, TransactionType } from '@/types/transaction'

interface SpringPage<T> {
  content: T[]
  totalElements: number
  totalPages: number
  number: number
  size: number
}

const DEFAULT_PAGE_SIZE = 200

interface FetchOptions {
  from: string
  to: string
  size?: number
}

async function fetchTransactions({ from, to, size = DEFAULT_PAGE_SIZE }: FetchOptions): Promise<Transaction[]> {
  const { data } = await client.get<SpringPage<Transaction>>('/api/v1/transactions', {
    params: { page: 0, size, from, to },
  })
  return data.content
}

export function useTransactions(opts: FetchOptions) {
  return useQuery({
    queryKey: ['transactions', opts.from, opts.to, opts.size ?? DEFAULT_PAGE_SIZE],
    queryFn: () => fetchTransactions(opts),
  })
}

interface InfiniteFetchOptions {
  from?: string
  to?: string
  size?: number
}

async function fetchTransactionsPage(
  { from, to, size = DEFAULT_PAGE_SIZE }: InfiniteFetchOptions,
  page: number,
): Promise<SpringPage<Transaction>> {
  const { data } = await client.get<SpringPage<Transaction>>('/api/v1/transactions', {
    params: { page, size, from, to },
  })
  return data
}

export function infiniteTransactionsOptions(opts: InfiniteFetchOptions) {
  return infiniteQueryOptions({
    queryKey: ['transactions', 'infinite', opts.from ?? null, opts.to ?? null, opts.size ?? DEFAULT_PAGE_SIZE],
    queryFn: ({ pageParam }) => fetchTransactionsPage(opts, pageParam),
    initialPageParam: 0,
    getNextPageParam: (lastPage: SpringPage<Transaction>) =>
      lastPage.number + 1 < lastPage.totalPages ? lastPage.number + 1 : undefined,
  })
}

export function useInfiniteTransactions(opts: InfiniteFetchOptions) {
  return useInfiniteQuery(infiniteTransactionsOptions(opts))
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
  accountId?: string | null
  description: string | null
  currency: string
}

async function addTransaction(payload: CreateTransactionRequest): Promise<Transaction> {
  const { data } = await client.post<Transaction>('/api/v1/transactions', payload)
  return data
}

function invalidateTransactionData(queryClient: ReturnType<typeof useQueryClient>) {
  queryClient.invalidateQueries({ queryKey: ['transactions'] })
  queryClient.invalidateQueries({ queryKey: ['analytics'] })
}

export function useAddTransaction() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: addTransaction,
    onSuccess: () => invalidateTransactionData(queryClient),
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
  accountId?: string | null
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
    onSuccess: () => invalidateTransactionData(queryClient),
  })
}

export function useDeleteTransaction() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => client.delete(`/api/v1/transactions/${id}`),
    onSuccess: () => invalidateTransactionData(queryClient),
  })
}
