import { useState, useMemo } from 'react'
import { addDays, format, subDays } from 'date-fns'
import { WeeklySpendingChart } from '@/components/charts/WeeklySpendingChart/WeeklySpendingChart'
import { SpendingByCategoryChart } from '@/components/charts/SpendingByCategoryChart/SpendingByCategoryChart'
import { RecentTransactions } from '@/components/transactions/RecentTransactions/RecentTransactions'
import { BudgetOverviewWidget } from '@/components/budgets/BudgetOverviewWidget/BudgetOverviewWidget'
import { TransactionModal } from '@/components/transactions/TransactionModal/TransactionModal'
import { useTransactions } from '@/api/transactions'
import { usePrefetchAppData } from '@/api/prefetch'
import './DashboardPage.scss'

export function DashboardPage() {
  const [addModalOpen, setAddModalOpen] = useState(false)
  usePrefetchAppData()

  const today = useMemo(() => new Date(), [])
  const recentFrom  = format(subDays(today, 30), 'yyyy-MM-dd')
  const recentTo    = format(addDays(today, 30), 'yyyy-MM-dd')

  const { data: recentTransactions } = useTransactions({ from: recentFrom, to: recentTo })

  const filteredRecent = recentTransactions ?? []

  return (
    <div className="dashboard-page">
      <div className="dashboard-page__background" aria-hidden="true" />

      <div className="dashboard-page__header">
        <div className="dashboard-page__header-top">
          <h1 className="dashboard-page__title">Dashboard</h1>
        </div>
      </div>

      <div className="dashboard-page__content">
        <div className="dashboard-page__grid">
          <WeeklySpendingChart />
          <SpendingByCategoryChart />
          <BudgetOverviewWidget />
          <RecentTransactions transactions={filteredRecent} onAddTransaction={() => setAddModalOpen(true)} />
        </div>
      </div>

      <TransactionModal open={addModalOpen} onOpenChange={setAddModalOpen} />
    </div>
  )
}
