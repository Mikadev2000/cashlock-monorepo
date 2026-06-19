import { useState, useMemo, useCallback } from 'react'
import { addDays, format, startOfMonth, subDays } from 'date-fns'
import { WeeklySpendingChart } from '@/components/charts/WeeklySpendingChart/WeeklySpendingChart'
import { SpendingByCategoryChart } from '@/components/charts/SpendingByCategoryChart/SpendingByCategoryChart'
import { RecentTransactions } from '@/components/transactions/RecentTransactions/RecentTransactions'
import { BudgetOverviewWidget } from '@/components/budgets/BudgetOverviewWidget/BudgetOverviewWidget'
import { TransactionModal } from '@/components/transactions/TransactionModal/TransactionModal'
import { AccountDropdown } from '@/components/ui/AccountDropdown/AccountDropdown'
import { useCurrency } from '@/context/CurrencyContext'
import { useTransactions } from '@/api/transactions'
import { useTotals } from '@/api/analytics'
import { useAccounts } from '@/api/reference'
import './DashboardPage.scss'

export function DashboardPage() {
  const { currency } = useCurrency()
  const [selectedAccountId, setSelectedAccountId] = useState<string | null>(null)
  const [addModalOpen, setAddModalOpen] = useState(false)
  const { data: accountsData = [] } = useAccounts()

  const accountOptions = useMemo(
    () => [...accountsData].sort((a, b) => a.name.localeCompare(b.name)),
    [accountsData],
  )

  const today = useMemo(() => new Date(), [])
  const monthStart  = format(startOfMonth(today), 'yyyy-MM-dd')
  const todayKey    = format(today, 'yyyy-MM-dd')
  const recentFrom  = format(subDays(today, 30), 'yyyy-MM-dd')
  const recentTo    = format(addDays(today, 30), 'yyyy-MM-dd')

  const { data: expenseTotals } = useTotals(monthStart, todayKey, 'EXPENSE', { accountId: selectedAccountId })
  const { data: incomeTotals }  = useTotals(monthStart, todayKey, 'INCOME',  { accountId: selectedAccountId })

  const { data: recentTransactions } = useTransactions({ from: recentFrom, to: recentTo })

  const filteredRecent = useMemo(() => {
    const all = recentTransactions ?? []
    if (!selectedAccountId) return all
    return all.filter((tx) => tx.accountId === selectedAccountId)
  }, [recentTransactions, selectedAccountId])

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
              accounts={accountOptions}
              selectedId={selectedAccountId}
              onSelect={setSelectedAccountId}
            />
          </div>
          <div className="dashboard-page__meta-item">
            <span className="dashboard-page__meta-label">Total Expenses</span>
            <span className="dashboard-page__meta-value dashboard-page__meta-value--debit">
              {fmt(expenseTotals?.total ?? 0)}
            </span>
          </div>
          <div className="dashboard-page__meta-item">
            <span className="dashboard-page__meta-label">Total Income</span>
            <span className="dashboard-page__meta-value dashboard-page__meta-value--credit">
              {fmt(incomeTotals?.total ?? 0)}
            </span>
          </div>
        </div>
      </div>

      <div className="dashboard-page__content">
        <div className="dashboard-page__grid">
          <WeeklySpendingChart accountId={selectedAccountId} />
          <SpendingByCategoryChart accountId={selectedAccountId} />
          <BudgetOverviewWidget />
          <RecentTransactions transactions={filteredRecent} onAddTransaction={() => setAddModalOpen(true)} />
        </div>
      </div>

      <TransactionModal open={addModalOpen} onOpenChange={setAddModalOpen} />
    </div>
  )
}
