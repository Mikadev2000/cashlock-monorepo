import { useState, useMemo, useCallback } from 'react'
import { WeeklySpendingChart } from '@/components/charts/WeeklySpendingChart/WeeklySpendingChart'
import { SpendingByCategoryChart } from '@/components/charts/SpendingByCategoryChart/SpendingByCategoryChart'
import { RecentTransactions } from '@/components/transactions/RecentTransactions/RecentTransactions'
import { TransactionModal } from '@/components/transactions/TransactionModal/TransactionModal'
import { AccountDropdown } from '@/components/ui/AccountDropdown/AccountDropdown'
import { useCurrency } from '@/context/CurrencyContext'
import { useTransactions } from '@/api/transactions'
import './DashboardPage.scss'

export function DashboardPage() {
  const { currency } = useCurrency()
  const { data: transactions } = useTransactions()
  const [selectedCard, setSelectedCard] = useState<string | null>(null)
  const [addModalOpen, setAddModalOpen] = useState(false)

  const cards = useMemo(() => {
    const names = new Set<string>()
    transactions?.forEach((tx) => {
      if (tx.cardName) names.add(tx.cardName)
    })
    return Array.from(names).sort((a, b) => a.localeCompare(b))
  }, [transactions])

  const filteredTx = useMemo(
    () => {
      const all = transactions ?? []
      return selectedCard ? all.filter((tx) => tx.cardName === selectedCard) : all
    },
    [transactions, selectedCard],
  )

  const totalExpenses = useMemo(
    () =>
      filteredTx
        .filter((tx) => tx.type === 'EXPENSE')
        .reduce((sum, tx) => sum + tx.amount, 0),
    [filteredTx],
  )

  const totalIncome = useMemo(
    () =>
      filteredTx
        .filter((tx) => tx.type === 'INCOME')
        .reduce((sum, tx) => sum + tx.amount, 0),
    [filteredTx],
  )

  const fmt = useCallback(
    (amount: number) =>
      new Intl.NumberFormat('en', { style: 'currency', currency }).format(amount),
    [currency],
  )

  return (
    <div className="dashboard-page">
      <div className="dashboard-page__header">
        <div className="dashboard-page__header-top">
          <h1 className="dashboard-page__title">Dashboard</h1>
        </div>

        <div className="dashboard-page__meta">
          <div className="dashboard-page__meta-item">
            <span className="dashboard-page__meta-label">Account</span>
            <AccountDropdown
              cards={cards}
              selected={selectedCard}
              onSelect={setSelectedCard}
            />
          </div>
          <div className="dashboard-page__meta-item">
            <span className="dashboard-page__meta-label">Total Expenses</span>
            <span className="dashboard-page__meta-value dashboard-page__meta-value--debit">
              {fmt(totalExpenses)}
            </span>
          </div>
          <div className="dashboard-page__meta-item">
            <span className="dashboard-page__meta-label">Total Income</span>
            <span className="dashboard-page__meta-value dashboard-page__meta-value--credit">
              {fmt(totalIncome)}
            </span>
          </div>
        </div>
      </div>

      <div className="dashboard-page__content">
        <div className="dashboard-page__grid">
          <WeeklySpendingChart />
          <SpendingByCategoryChart />
          <RecentTransactions transactions={filteredTx} onAddTransaction={() => setAddModalOpen(true)} />
        </div>
      </div>

      <TransactionModal open={addModalOpen} onOpenChange={setAddModalOpen} />
    </div>
  )
}
