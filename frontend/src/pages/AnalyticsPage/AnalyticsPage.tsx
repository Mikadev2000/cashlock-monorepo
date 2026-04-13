import { MonthOverviewChart } from '@/components/charts/MonthOverviewChart/MonthOverviewChart'
import './AnalyticsPage.scss'

export function AnalyticsPage() {
  return (
    <div className="analytics-page">
      <div className="analytics-page__header">
        <div className="analytics-page__header-top">
          <h1 className="analytics-page__title">Analytics</h1>
        </div>
      </div>

      <div className="analytics-page__content">
        <div className="analytics-page__grid">
          <MonthOverviewChart />
        </div>
      </div>
    </div>
  )
}
