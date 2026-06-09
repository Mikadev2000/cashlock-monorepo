import { useMemo } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import client from '@/api/client'
import { getCached, setCached } from '@/lib/queryPersistence'

export interface SubcategoryDto {
  id: string
  name: string
  icon: string | null
  excludeFromAnalytics: boolean
}

export interface CategoryDto {
  id: string
  name: string
  icon: string | null
  color: string | null
  excludeFromAnalytics: boolean
  subcategories: SubcategoryDto[]
}

export type AccountType =
  | 'CURRENT'
  | 'SAVINGS'
  | 'CASH_ISA'
  | 'STOCKS_ISA'
  | 'LISA'
  | 'HTB_ISA'
  | 'PENSION'
  | 'INVESTMENT'
  | 'CREDIT'
  | 'CASH'

export const ACCOUNT_TYPE_LABELS: Record<AccountType, string> = {
  CURRENT: 'Current Account',
  SAVINGS: 'Savings Account',
  CASH_ISA: 'Cash ISA',
  STOCKS_ISA: 'Stocks & Shares ISA',
  LISA: 'Lifetime ISA (LISA)',
  HTB_ISA: 'Help to Buy ISA',
  PENSION: 'Pension / SIPP',
  INVESTMENT: 'Investment Account',
  CREDIT: 'Credit Card',
  CASH: 'Cash',
}

export const SAVINGS_ACCOUNT_TYPES: AccountType[] = [
  'SAVINGS', 'CASH_ISA', 'STOCKS_ISA', 'LISA', 'HTB_ISA', 'PENSION', 'INVESTMENT',
]

export interface AccountDto {
  id: string
  name: string
  type: AccountType
  institution: string | null
  initialBalance: number
  currency: string
  isDefault: boolean
  isArchived: boolean
  currentBalance: number
  createdAt: string
}

export interface CreateAccountRequest {
  name: string
  type: AccountType
  institution: string | null
  initialBalance: number
  currency: string
  isDefault: boolean
}

export interface UpdateAccountRequest {
  name: string
  type: AccountType
  institution: string | null
  initialBalance: number
  currency: string
  isDefault: boolean
}

export interface CardDto {
  id: string
  name: string
  type: string | null
  lastFour: string | null
  color: string | null
  isDefault: boolean
  value: number
  isArchived: boolean
  accountId: string | null
  accountName: string | null
}

export interface BrandDto {
  id: string
  name: string
  categoryId: string | null
  logo: string | null
  color: string | null
  isDefault: boolean
  isArchived: boolean
}

export interface CreateCategoryRequest {
  name: string
  icon: string | null
  color: string | null
  isDefault?: boolean
  excludeFromAnalytics?: boolean
}

export interface CreateCardRequest {
  name: string
  type: string | null
  lastFour: string | null
  color: string | null
  isDefault?: boolean
  value?: number
  accountId?: string | null
}

export interface UpdateCardRequest {
  name: string
  type: string | null
  lastFour: string | null
  color: string | null
  isDefault: boolean
  value: number
  accountId?: string | null
}

export interface CreateSubcategoryRequest {
  name: string
  categoryId: string
  icon?: string | null
  excludeFromAnalytics?: boolean
}

export interface CreateBrandRequest {
  name: string
  categoryId: string | null
  logo: string | null
  color: string | null
  isDefault?: boolean
}

export interface LocationDto {
  id: string
  name: string
  address: string | null
}

export interface CreateLocationRequest {
  name: string
  address: string | null
}

async function fetchCategories(): Promise<CategoryDto[]> {
  const { data } = await client.get<CategoryDto[]>('/api/v1/categories')
  return data
}

async function fetchCards(): Promise<CardDto[]> {
  const { data } = await client.get<CardDto[]>('/api/v1/cards')
  return data
}

async function fetchAccounts(): Promise<AccountDto[]> {
  const { data } = await client.get<AccountDto[]>('/api/v1/accounts')
  return data
}

async function fetchBrands(): Promise<BrandDto[]> {
  const { data } = await client.get<BrandDto[]>('/api/v1/brands')
  return data
}

async function createCategory(payload: CreateCategoryRequest): Promise<CategoryDto> {
  const { data } = await client.post<CategoryDto>('/api/v1/categories', payload)
  return data
}

async function createCard(payload: CreateCardRequest): Promise<CardDto> {
  const { data } = await client.post<CardDto>('/api/v1/cards', payload)
  return data
}

async function createSubcategory(payload: CreateSubcategoryRequest): Promise<SubcategoryDto> {
  const { data } = await client.post<SubcategoryDto>('/api/v1/subcategories', payload)
  return data
}

async function createBrand(payload: CreateBrandRequest): Promise<BrandDto> {
  const { data } = await client.post<BrandDto>('/api/v1/brands', payload)
  return data
}

export function withIcon(icon: string | null | undefined, name: string): string {
  return icon ? `${icon} ${name}` : name
}

export function useCategoryIconMap() {
  const { data: categories = [] } = useCategories()
  return useMemo(() => {
    const catIconMap = new Map<string, string | null>()
    const subIconMap = new Map<string, string | null>()
    for (const cat of categories) {
      catIconMap.set(cat.name, cat.icon)
      for (const sub of cat.subcategories) {
        subIconMap.set(sub.name, sub.icon)
      }
    }
    return { catIconMap, subIconMap }
  }, [categories])
}

export function useCategories() {
  return useQuery({
    queryKey: ['categories'],
    queryFn: async () => {
      const data = await fetchCategories()
      setCached('categories', data)
      return data
    },
    initialData: () => getCached<CategoryDto[]>('categories'),
    initialDataUpdatedAt: 0,
    staleTime: 5 * 60 * 1000,
  })
}

export function useCards() {
  return useQuery({
    queryKey: ['cards'],
    queryFn: async () => {
      const data = await fetchCards()
      setCached('cards', data)
      return data
    },
    initialData: () => getCached<CardDto[]>('cards'),
    initialDataUpdatedAt: 0,
    staleTime: 5 * 60 * 1000,
  })
}

export function useBrands() {
  return useQuery({
    queryKey: ['brands'],
    queryFn: async () => {
      const data = await fetchBrands()
      setCached('brands', data)
      return data
    },
    initialData: () => getCached<BrandDto[]>('brands'),
    initialDataUpdatedAt: 0,
    staleTime: 5 * 60 * 1000,
  })
}

export function useCreateCategory() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: createCategory,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['categories'] }),
  })
}

export function useUpdateCategory() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...payload }: { id: string } & CreateCategoryRequest) =>
      client.put<CategoryDto>(`/api/v1/categories/${id}`, payload).then(r => r.data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['categories'] }),
  })
}

export function useCreateSubcategory() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: createSubcategory,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['categories'] }),
  })
}

export function useUpdateSubcategory() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...payload }: { id: string } & CreateSubcategoryRequest) =>
      client.put<SubcategoryDto>(`/api/v1/subcategories/${id}`, payload).then(r => r.data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['categories'] }),
  })
}

export function useCreateCard() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: createCard,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['cards'] }),
  })
}

export function useUpdateCard() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...payload }: { id: string } & UpdateCardRequest) =>
      client.put<CardDto>(`/api/v1/cards/${id}`, payload).then(r => r.data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['cards'] }),
  })
}

export function useArchiveCard() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => client.delete(`/api/v1/cards/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['cards'] }),
  })
}

export function useCreateBrand() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: createBrand,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['brands'] }),
  })
}

export function useUpdateBrand() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...payload }: { id: string } & CreateBrandRequest) =>
      client.put<BrandDto>(`/api/v1/brands/${id}`, payload).then(r => r.data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['brands'] }),
  })
}

export function useDeleteCategory() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => client.delete(`/api/v1/categories/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['categories'] }),
  })
}

export function useDeleteSubcategory() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => client.delete(`/api/v1/subcategories/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['categories'] }),
  })
}

export function useDeleteBrand() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => client.delete(`/api/v1/brands/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['brands'] }),
  })
}

export function useLocations() {
  return useQuery({
    queryKey: ['locations'],
    queryFn: async () => {
      const { data } = await client.get<LocationDto[]>('/api/v1/locations')
      setCached('locations', data)
      return data
    },
    initialData: () => getCached<LocationDto[]>('locations'),
    initialDataUpdatedAt: 0,
    staleTime: 5 * 60 * 1000,
  })
}

export function useCreateLocation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: CreateLocationRequest) =>
      client.post<LocationDto>('/api/v1/locations', payload).then(r => r.data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['locations'] }),
  })
}

export function useUpdateLocation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...payload }: { id: string } & CreateLocationRequest) =>
      client.put<LocationDto>(`/api/v1/locations/${id}`, payload).then(r => r.data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['locations'] }),
  })
}

export function useDeleteLocation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => client.delete(`/api/v1/locations/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['locations'] }),
  })
}

export function useAccounts() {
  return useQuery({
    queryKey: ['accounts'],
    queryFn: async () => {
      const data = await fetchAccounts()
      setCached('accounts', data)
      return data
    },
    initialData: () => getCached<AccountDto[]>('accounts'),
    initialDataUpdatedAt: 0,
    staleTime: 5 * 60 * 1000,
  })
}

export function useCreateAccount() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: CreateAccountRequest) =>
      client.post<AccountDto>('/api/v1/accounts', payload).then(r => r.data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['accounts'] }),
  })
}

export function useUpdateAccount() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...payload }: { id: string } & UpdateAccountRequest) =>
      client.put<AccountDto>(`/api/v1/accounts/${id}`, payload).then(r => r.data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['accounts'] }),
  })
}

export function useArchiveAccount() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => client.delete(`/api/v1/accounts/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['accounts'] }),
  })
}
