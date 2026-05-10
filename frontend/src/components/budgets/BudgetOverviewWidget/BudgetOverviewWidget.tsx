import { useMemo } from 'react'
import { getYear, getMonth } from 'date-fns'
import { Link } from 'react-router'
import { PiggyBank } from 'lucide-react'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card/Card'
import { useBudgets } from '@/api/budgets'
import { useCurrency } from '@/context/CurrencyContext'
import { withIcon } from '@/api/reference'
import './BudgetOverviewWidget.scss'

function progressStatus(percentUsed: number): 'warning' | 'danger' | undefined {
  if (percentUsed >= 100) return 'danger'
  if (percentUsed >= 75) return 'warning'
  return undefined
}

export function BudgetOverviewWidget() {
  const today = useMemo(() => new Date(), [])
  const year = getYear(today)
  const month = getMonth(today) + 1

  const { data: budgets = [], isLoading } = useBudgets(year, month)
  const { currency } = useCurrency()

  const fmt = (n: number) =>
    new Intl.NumberFormat('en', { style: 'currency', currency }).format(n)

  const sorted = useMemo(
    () => [...budgets].sort((a, b) => b.percentUsed - a.percentUsed).slice(0, 5),
    [budgets],
  )

  if (!isLoading && budgets.length === 0) return null

  return (
    <Card className="budget-overview-widget">
      <CardHeader>
        <div className="budget-overview-widget__header-row">
          <PiggyBank size={16} className="budget-overview-widget__icon" />
          <CardTitle>Monthly Budgets</CardTitle>
        </div>
        <Link to="/budgets" className="budget-overview-widget__view-all">
          View all
        </Link>
      </CardHeader>

      <CardContent>
        {isLoading ? (
          <div className="budget-overview-widget__skeleton">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="budget-overview-widget__skeleton-row" />
            ))}
          </div>
        ) : (
          <div className="budget-overview-widget__list">
            {sorted.map((budget) => {
              const status = progressStatus(budget.percentUsed)
              const fill = Math.min(budget.percentUsed, 100)
              return (
                <div key={budget.id} className="budget-overview-widget__row">
                  <div className="budget-overview-widget__row-header">
                    <div className="budget-overview-widget__name-row">
                      {budget.categoryColor && (
                        <span
                          className="budget-overview-widget__swatch"
                          style={{ background: budget.categoryColor }}
                        />
                      )}
                      <span className="budget-overview-widget__name">
                        {withIcon(budget.categoryIcon, budget.subcategoryName ?? budget.categoryName)}
                        {budget.subcategoryName && (
                          <span className="budget-overview-widget__parent-label"> ({budget.categoryName})</span>
                        )}
                      </span>
                    </div>
                    <span className="budget-overview-widget__amounts">
                      {fmt(budget.spent)} / {fmt(budget.effectiveAmount)}
                    </span>
                  </div>
                  <div className="budget-overview-widget__bar-track">
                    <div
                      className="budget-overview-widget__bar-fill"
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
