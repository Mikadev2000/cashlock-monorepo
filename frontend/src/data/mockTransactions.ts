import type { Transaction } from '@/types/transaction'

export const MOCK_TRANSACTIONS: Transaction[] = [
  { id: 'mock-1',  date: '2026-04-08', type: 'DEBIT',    amount: 45.50,   currency: 'GBP', categoryName: 'Food & Drink',  subcategoryName: 'Restaurants',  brandName: 'Dishoom',     locationName: null, cardName: 'Monzo',  toCardName: null,      description: 'Dinner with friends' },
  { id: 'mock-2',  date: '2026-04-07', type: 'DEBIT',    amount: 89.99,   currency: 'GBP', categoryName: 'Shopping',      subcategoryName: 'Clothing',     brandName: 'ASOS',        locationName: null, cardName: 'Amex',   toCardName: null,      description: null },
  { id: 'mock-3',  date: '2026-04-06', type: 'DEBIT',    amount: 62.30,   currency: 'GBP', categoryName: 'Transport',     subcategoryName: 'Fuel',         brandName: 'BP',          locationName: null, cardName: 'Monzo',  toCardName: null,      description: null },
  { id: 'mock-4',  date: '2026-04-05', type: 'CREDIT',   amount: 2800.00, currency: 'GBP', categoryName: 'Income',        subcategoryName: null,           brandName: null,          locationName: null, cardName: 'Monzo',  toCardName: null,      description: 'Monthly salary' },
  { id: 'mock-5',  date: '2026-04-04', type: 'DEBIT',    amount: 34.17,   currency: 'GBP', categoryName: 'Food & Drink',  subcategoryName: 'Groceries',    brandName: 'Tesco',       locationName: null, cardName: 'Amex',   toCardName: null,      description: null },
  { id: 'mock-6',  date: '2026-04-03', type: 'DEBIT',    amount: 15.99,   currency: 'GBP', categoryName: 'Entertainment', subcategoryName: 'Subscriptions',brandName: 'Netflix',     locationName: null, cardName: 'Amex',   toCardName: null,      description: null },
  { id: 'mock-7',  date: '2026-04-02', type: 'TRANSFER', amount: 500.00,  currency: 'GBP', categoryName: null,            subcategoryName: null,           brandName: null,          locationName: null, cardName: 'Monzo',  toCardName: 'Savings', description: 'Monthly savings' },
  { id: 'mock-8',  date: '2026-04-01', type: 'DEBIT',    amount: 87.50,   currency: 'GBP', categoryName: 'Bills',         subcategoryName: 'Utilities',    brandName: 'British Gas', locationName: null, cardName: 'Monzo',  toCardName: null,      description: null },
  { id: 'mock-9',  date: '2026-03-30', type: 'DEBIT',    amount: 4.75,    currency: 'GBP', categoryName: 'Food & Drink',  subcategoryName: 'Coffee',       brandName: 'Costa',       locationName: null, cardName: 'Monzo',  toCardName: null,      description: null },
  { id: 'mock-10', date: '2026-03-28', type: 'DEBIT',    amount: 25.99,   currency: 'GBP', categoryName: 'Health',        subcategoryName: 'Gym',          brandName: 'PureGym',     locationName: null, cardName: 'Amex',   toCardName: null,      description: null },
]
