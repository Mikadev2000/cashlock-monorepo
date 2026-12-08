import { useMemo, useState } from 'react'
import { getYear, getMonth } from 'date-fns'
import { Tabs, TabsList, TabsTrigger, TabsPanel } from '@/components/ui/Tabs/Tabs'
import { MonthlySpendingChart } from '@/components/charts/MonthlySpendingChart/MonthlySpendingChart'
import { MonthStatsRow } from '@/components/charts/MonthStatsRow/MonthStatsRow'
import { TopCategoriesTable } from '@/components/charts/TopCategoriesTable/TopCategoriesTable'
import { InsightsPanel } from '@/components/charts/InsightsPanel/InsightsPanel'
import { BudgetAnalyticsPanel } from '@/components/budgets/BudgetAnalyticsPanel/BudgetAnalyticsPanel'
import { AccountDropdown } from '@/components/ui/AccountDropdown/AccountDropdown'
import { useAccounts } from '@/api/reference'
import { Stack } from '@/components/layout/Stack/Stack'
import './AnalyticsPage.scss'

export function AnalyticsPage() {
  const [selectedAccountId, setSelectedAccountId] = useState<string | null>(null)
  const today = useMemo(() => new Date(), [])
  const [selectedPeriod, setSelectedPeriod] = useState({
    year: getYear(today),
    month: getMonth(today) + 1,
  })
  const { data: accountsData = [] } = useAccounts()

  const accountOptions = useMemo(
    () => [...accountsData].sort((a, b) => a.name.localeCompare(b.name)),
    [accountsData],
  )

  return (
    <Stack direction="column" gap={0} className="analytics-page">
      <div className="analytics-page__background" aria-hidden="true" />

      <Tabs defaultValue="overview">
        <Stack direction="column" gap="var(--cl-size-space-6)" className="analytics-page__header">
          <Stack justifyContent="space-between" alignItems="flex-start" gap={0} className="analytics-page__header-top">
            <h1 className="analytics-page__title">Analytics</h1>
            <Stack alignItems="center" gap="var(--cl-size-space-3)" className="analytics-page__controls">
              <AccountDropdown
                accounts={accountOptions}
                selectedId={selectedAccountId}
                onSelect={setSelectedAccountId}
              />
            </Stack>
          </Stack>
          <TabsList variant="line">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="insights">Insights</TabsTrigger>
            <TabsTrigger value="budgets">Budgets</TabsTrigger>
          </TabsList>
        </Stack>

        <TabsPanel value="overview">
          <div className="analytics-page__grid">
            <div className="analytics-page__full-width">
              <MonthStatsRow
                accountId={selectedAccountId}
                year={selectedPeriod.year}
                month={selectedPeriod.month}
              />
            </div>
            <div className="analytics-page__full-width">
              <MonthlySpendingChart
                accountId={selectedAccountId}
                year={selectedPeriod.year}
                selectedMonth={selectedPeriod.month}
                onSelectPeriod={setSelectedPeriod}
              />
            </div>
            <TopCategoriesTable
              title="Top 10 Categories"
              groupByField="categoryName"
              columnLabel="Category"
              barColor="--cl-colour-chart-categorical-default-01"
              accountId={selectedAccountId}
              year={selectedPeriod.year}
              month={selectedPeriod.month}
            />
            <TopCategoriesTable
              title="Top 10 Subcategories"
              groupByField="subcategoryName"
              columnLabel="Subcategory"
              barColor="--cl-colour-base-green-10"
              accountId={selectedAccountId}
              year={selectedPeriod.year}
              month={selectedPeriod.month}
            />
            <TopCategoriesTable
              title="Top 10 Brands"
              groupByField="brandName"
              columnLabel="Brand"
              barColor="--cl-colour-base-red-10"
              accountId={selectedAccountId}
              year={selectedPeriod.year}
              month={selectedPeriod.month}
            />
          </div>
        </TabsPanel>

        <TabsPanel value="year" />

        <TabsPanel value="insights">
          <InsightsPanel accountId={selectedAccountId} />
        </TabsPanel>

        <TabsPanel value="budgets">
          <div className="analytics-page__grid">
            <div className="analytics-page__full-width">
              <BudgetAnalyticsPanel year={selectedPeriod.year} month={selectedPeriod.month} />
            </div>
          </div>
        </TabsPanel>
      </Tabs>
    </Stack>
  )
}
