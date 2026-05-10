import { useMemo } from 'react'
import { useNavigate } from 'react-router'
import { getYear, getMonth } from 'date-fns'
import { PiggyBank } from 'lucide-react'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card/Card'
import { useBudgets } from '@/api/budgets'
import { useCurrency } from '@/context/CurrencyContext'
import './BudgetOverviewWidget.scss'

const SIZE = 72
const STROKE_WIDTH = 6
const RADIUS = (SIZE - STROKE_WIDTH) / 2
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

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
  const navigate = useNavigate()

  const handleItemClick = (categoryName: string, subcategoryName: string | null) => {
    const params = new URLSearchParams({ category: categoryName })
    if (subcategoryName) params.set('subcategory', subcategoryName)
    navigate(`/transactions?${params.toString()}`)
  }

  const fmt = (n: number) =>
    new Intl.NumberFormat('en', { style: 'currency', currency }).format(n)

  const sorted = useMemo(() => {
    const cats = budgets.filter((b) => b.subcategoryId === null)
      .sort((a, b) => a.categoryName.localeCompare(b.categoryName))

    const subsByCategory = new Map<string, typeof budgets>()
    for (const b of budgets.filter((b) => b.subcategoryId !== null)) {
      const arr = subsByCategory.get(b.categoryId) ?? []
      arr.push(b)
      subsByCategory.set(b.categoryId, arr)
    }

    const result: typeof budgets = []
    const seenCategoryIds = new Set<string>()
    for (const cat of cats) {
      result.push(cat)
      seenCategoryIds.add(cat.categoryId)
      const subs = (subsByCategory.get(cat.categoryId) ?? [])
        .sort((a, b) => (a.subcategoryName ?? '').localeCompare(b.subcategoryName ?? ''))
      result.push(...subs)
    }

    // subcategory budgets whose parent category has no budget of its own
    const orphans = budgets
      .filter((b) => b.subcategoryId !== null && !seenCategoryIds.has(b.categoryId))
      .sort((a, b) => {
        const c = a.categoryName.localeCompare(b.categoryName)
        return c !== 0 ? c : (a.subcategoryName ?? '').localeCompare(b.subcategoryName ?? '')
      })
    result.push(...orphans)

    return result
  }, [budgets])

  if (!isLoading && budgets.length === 0) return null

  return (
    <Card className="budget-overview-widget" size="sm">
      <CardHeader>
        <div className="budget-overview-widget__header-row">
          <PiggyBank size={16} className="budget-overview-widget__icon" />
          <CardTitle>Monthly Budgets</CardTitle>
        </div>
      </CardHeader>

      <CardContent>
        {isLoading ? (
          <div className="budget-overview-widget__list">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="budget-overview-widget__skeleton-item" />
            ))}
          </div>
        ) : (
          <div className="budget-overview-widget__list">
            {sorted.map((budget) => {
              const status = progressStatus(budget.percentUsed)
              const dashoffset = CIRCUMFERENCE * (1 - Math.min(budget.percentUsed, 100) / 100)
              return (
                <div
                  key={budget.id}
                  className="budget-overview-widget__item"
                  role="button"
                  tabIndex={0}
                  onClick={() => handleItemClick(budget.categoryName, budget.subcategoryName)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      handleItemClick(budget.categoryName, budget.subcategoryName)
                    }
                  }}
                >
                  <div className="budget-overview-widget__circle-wrap">
                    <svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`}>
                      <circle
                        cx={SIZE / 2}
                        cy={SIZE / 2}
                        r={RADIUS}
                        className="budget-overview-widget__track"
                      />
                      <circle
                        cx={SIZE / 2}
                        cy={SIZE / 2}
                        r={RADIUS}
                        className="budget-overview-widget__arc"
                        data-status={status}
                        strokeDasharray={CIRCUMFERENCE}
                        strokeDashoffset={dashoffset}
                      />
                    </svg>
                    {budget.categoryIcon && (
                      <span className="budget-overview-widget__emoji">
                        {budget.categoryIcon}
                      </span>
                    )}
                  </div>
                  <span className="budget-overview-widget__name">
                    {budget.subcategoryName ?? budget.categoryName}
                  </span>
                  <span className="budget-overview-widget__amounts">
                    {fmt(budget.spent)} / {fmt(budget.effectiveAmount)}
                  </span>
                </div>
              )
            })}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
