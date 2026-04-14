import { Tabs, TabsList, TabsTrigger, TabsPanel } from '@/components/ui/Tabs/Tabs'
import { MonthOverviewChart } from '@/components/charts/MonthOverviewChart/MonthOverviewChart'
import { MonthStatsRow } from '@/components/charts/MonthStatsRow/MonthStatsRow'
import { TopCategoriesTable } from '@/components/charts/TopCategoriesTable/TopCategoriesTable'
import './AnalyticsPage.scss'

export function AnalyticsPage() {
  return (
    <div className="analytics-page">
      <Tabs defaultValue="overview">
        <div className="analytics-page__header">
          <div className="analytics-page__header-top">
            <h1 className="analytics-page__title">Analytics</h1>
          </div>
          <TabsList>
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="year">Year</TabsTrigger>
            <TabsTrigger value="insights">Insights</TabsTrigger>
          </TabsList>
        </div>

        <TabsPanel value="overview">
          <div className="analytics-page__content">
            <div className="analytics-page__grid">
              <div className="analytics-page__full-width">
                <MonthStatsRow />
              </div>
              <div className="analytics-page__full-width">
                <MonthOverviewChart />
              </div>
              <TopCategoriesTable
                title="Top 10 Categories"
                groupByField="categoryName"
                columnLabel="Category"
                barColor="--cl-colour-chart-categorical-default-01"
              />
              <TopCategoriesTable
                title="Top 10 Subcategories"
                groupByField="subcategoryName"
                columnLabel="Subcategory"
                barColor="--cl-colour-base-green-10"
              />
              <TopCategoriesTable
                title="Top 10 Brands"
                groupByField="brandName"
                columnLabel="Brand"
                barColor="--cl-colour-base-red-10"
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
      </Tabs>
    </div>
  )
}
