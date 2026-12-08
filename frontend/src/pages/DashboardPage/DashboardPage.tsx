import { useState, useMemo } from 'react'
import { addDays, format, subDays } from 'date-fns'
import { WeeklySpendingChart } from '@/components/charts/WeeklySpendingChart/WeeklySpendingChart'
import { SpendingByCategoryChart } from '@/components/charts/SpendingByCategoryChart/SpendingByCategoryChart'
import { RecentTransactions } from '@/components/transactions/RecentTransactions/RecentTransactions'
import { BudgetOverviewWidget } from '@/components/budgets/BudgetOverviewWidget/BudgetOverviewWidget'
import { TransactionModal } from '@/components/transactions/TransactionModal/TransactionModal'
import { useTransactions } from '@/api/transactions'
import { usePrefetchAppData } from '@/api/prefetch'
import { Stack } from '@/components/layout/Stack/Stack'
import { StackItem } from '@/components/layout/Stack/Stack.components'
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
    <Stack direction="column" gap={0} className="dashboard-page">
      <div className="dashboard-page__background" aria-hidden="true" />

      <Stack direction="column" gap="var(--cl-size-space-3)" className="dashboard-page__header">
        <Stack justifyContent="space-between" alignItems="flex-start" gap={0} className="dashboard-page__header-top">
          <h1 className="dashboard-page__title">Dashboard</h1>
        </Stack>
      </Stack>

      <StackItem className="dashboard-page__content">
        <div className="dashboard-page__grid">
          <WeeklySpendingChart />
          <SpendingByCategoryChart />
          <BudgetOverviewWidget />
          <RecentTransactions transactions={filteredRecent} onAddTransaction={() => setAddModalOpen(true)} />
        </div>
      </StackItem>

      <TransactionModal open={addModalOpen} onOpenChange={setAddModalOpen} />
    </Stack>
  )
}
