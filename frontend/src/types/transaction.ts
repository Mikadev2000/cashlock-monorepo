export type TransactionType = 'EXPENSE' | 'INCOME' | 'TRANSFER'

export interface Transaction {
  id: string
  amount: number
  categoryName: string | null
  subcategoryName: string | null
  brandName: string | null
  locationName: string | null
  cardName: string | null
  toCardName: string | null // Transfers only — destination card
  accountId: string | null
  date: string // "YYYY-MM-DD"
  createdAt: string // ISO instant the server saved the entry
  description: string | null
  type: TransactionType | null
  currency: string
}
