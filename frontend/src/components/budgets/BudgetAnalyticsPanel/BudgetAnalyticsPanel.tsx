import { useMemo } from 'react'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card/Card'
import { useBudgets } from '@/api/budgets'
import { useCurrency } from '@/context/CurrencyContext'
import './BudgetAnalyticsPanel.scss'

interface BudgetAnalyticsPanelProps {
  year: number
  month: number
}

function progressStatus(percentUsed: number): 'warning' | 'danger' | undefined {
  if (percentUsed >= 100) return 'danger'
  if (percentUsed >= 75) return 'warning'
  return undefined
}

export function BudgetAnalyticsPanel({ year, month }: BudgetAnalyticsPanelProps) {
  const { data: budgets = [], isLoading } = useBudgets(year, month)
  const { currency } = useCurrency()

  const sorted = useMemo(
    () => [...budgets].sort((a, b) => b.percentUsed - a.percentUsed),
    [budgets],
  )

  const fmt = (n: number) =>
    new Intl.NumberFormat('en', { style: 'currency', currency }).format(n)

  if (!isLoading && budgets.length === 0) {
    return (
      <div className="budget-analytics-panel__empty">
        No budgets set for this month.
      </div>
    )
  }

  return (
    <Card className="budget-analytics-panel">
      <CardHeader>
        <CardTitle>Budget vs Actual</CardTitle>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="budget-analytics-panel__skeleton">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="budget-analytics-panel__skeleton-row" />
            ))}
          </div>
        ) : (
          <div className="budget-analytics-panel__list">
            {sorted.map((budget) => {
              const status = progressStatus(budget.percentUsed)
              const fill = Math.min(budget.percentUsed, 100)
              return (
                <div key={budget.id} className="budget-analytics-panel__row">
                  <div className="budget-analytics-panel__meta">
                    <div className="budget-analytics-panel__name-row">
                      {budget.categoryColor && (
                        <span
                          className="budget-analytics-panel__swatch"
                          style={{ background: budget.categoryColor }}
                        />
                      )}
                      <span className="budget-analytics-panel__name">
                        {budget.subcategoryName ?? budget.categoryName}
                        {budget.subcategoryName && (
                          <span className="budget-analytics-panel__parent-label"> ({budget.categoryName})</span>
                        )}
                      </span>
                    </div>
                    <div className="budget-analytics-panel__values">
                      <span className="budget-analytics-panel__spent" data-status={status}>
                        {fmt(budget.spent)}
                      </span>
                      <span className="budget-analytics-panel__separator">/</span>
                      <span className="budget-analytics-panel__effective">
                        {fmt(budget.effectiveAmount)}
                      </span>
                      <span
                        className="budget-analytics-panel__percent-badge"
                        data-status={status}
                      >
                        {budget.percentUsed}%
                      </span>
                    </div>
                  </div>
                  <div className="budget-analytics-panel__bar-track">
                    <div
                      className="budget-analytics-panel__bar-fill"
                      style={{ width: `${fill}%` }}
                      data-status={status}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
