export type TransactionType = 'DEBIT' | 'CREDIT' | 'TRANSFER'

export interface Transaction {
  id: string
  amount: number
  categoryName: string | null
  subcategoryName: string | null
  brandName: string | null
  locationName: string | null
  cardName: string | null
  toCardName: string | null // Transfers only — destination card
  date: string // "YYYY-MM-DD"
  description: string | null
  type: TransactionType | null
  currency: string
}
