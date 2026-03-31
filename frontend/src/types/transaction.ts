export type TransactionType = 'DEBIT' | 'CREDIT' | 'TRANSFER'

export interface Transaction {
  id: string
  amount: number
  categoryName: string | null
  subcategoryName: string | null
  locationName: string | null
  date: string // "YYYY-MM-DD"
  description: string | null
  type: TransactionType | null
  currency: string
}
