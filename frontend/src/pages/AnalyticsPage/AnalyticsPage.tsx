import { useMemo, useState } from 'react'
import { getYear, getMonth } from 'date-fns'
import { Tabs, TabsList, TabsTrigger, TabsPanel } from '@/components/ui/Tabs/Tabs'
import { MonthOverviewChart } from '@/components/charts/MonthOverviewChart/MonthOverviewChart'
import { MonthStatsRow } from '@/components/charts/MonthStatsRow/MonthStatsRow'
import { TopCategoriesTable } from '@/components/charts/TopCategoriesTable/TopCategoriesTable'
import { BudgetAnalyticsPanel } from '@/components/budgets/BudgetAnalyticsPanel/BudgetAnalyticsPanel'
import { AccountDropdown } from '@/components/ui/AccountDropdown/AccountDropdown'
import { PeriodDropdown } from '@/components/ui/PeriodDropdown/PeriodDropdown'
import { useCards } from '@/api/reference'
import './AnalyticsPage.scss'

export function AnalyticsPage() {
  const [selectedCard, setSelectedCard] = useState<string | null>(null)
  const today = useMemo(() => new Date(), [])
  const [selectedPeriod, setSelectedPeriod] = useState({
    year: getYear(today),
    month: getMonth(today) + 1,
  })
  const { data: cardsData = [] } = useCards()

  const cards = useMemo(
    () => [...cardsData].map(c => c.name).sort((a, b) => a.localeCompare(b)),
    [cardsData],
  )

  const selectedCardId = useMemo(
    () => cardsData.find(c => c.name === selectedCard)?.id ?? null,
    [cardsData, selectedCard],
  )

  return (
    <div className="analytics-page">
      <Tabs defaultValue="overview">
        <div className="analytics-page__header">
          <div className="analytics-page__header-top">
            <h1 className="analytics-page__title">Analytics</h1>
            <div className="analytics-page__controls">
              <PeriodDropdown selected={selectedPeriod} onSelect={setSelectedPeriod} />
              <AccountDropdown
                cards={cards}
                selected={selectedCard}
                onSelect={setSelectedCard}
              />
            </div>
          </div>
          <TabsList>
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="year">Year</TabsTrigger>
            <TabsTrigger value="insights">Insights</TabsTrigger>
            <TabsTrigger value="budgets">Budgets</TabsTrigger>
          </TabsList>
        </div>

        <TabsPanel value="overview">
          <div className="analytics-page__content">
            <div className="analytics-page__grid">
              <div className="analytics-page__full-width">
                <MonthStatsRow
                  cardId={selectedCardId}
                  year={selectedPeriod.year}
                  month={selectedPeriod.month}
                />
              </div>
              <div className="analytics-page__full-width">
                <MonthOverviewChart cardId={selectedCardId} />
              </div>
              <TopCategoriesTable
                title="Top 10 Categories"
                groupByField="categoryName"
                columnLabel="Category"
                barColor="--cl-colour-chart-categorical-default-01"
                cardId={selectedCardId}
                year={selectedPeriod.year}
                month={selectedPeriod.month}
              />
              <TopCategoriesTable
                title="Top 10 Subcategories"
                groupByField="subcategoryName"
                columnLabel="Subcategory"
                barColor="--cl-colour-base-green-10"
                cardId={selectedCardId}
                year={selectedPeriod.year}
                month={selectedPeriod.month}
              />
              <TopCategoriesTable
                title="Top 10 Brands"
                groupByField="brandName"
                columnLabel="Brand"
                barColor="--cl-colour-base-red-10"
                cardId={selectedCardId}
                year={selectedPeriod.year}
                month={selectedPeriod.month}
              />
            </div>
          </div>
        </TabsPanel>

        <TabsPanel value="year">
          <div className="analytics-page__content">
          </div>
        </TabsPanel>

        <TabsPanel value="insights">
          <div className="analytics-page__content">
          </div>
        </TabsPanel>

        <TabsPanel value="budgets">
          <div className="analytics-page__content">
            <div className="analytics-page__grid">
              <div className="analytics-page__full-width">
                <BudgetAnalyticsPanel year={selectedPeriod.year} month={selectedPeriod.month} />
              </div>
            </div>
          </div>
        </TabsPanel>
      </Tabs>
    </div>
  )
}
