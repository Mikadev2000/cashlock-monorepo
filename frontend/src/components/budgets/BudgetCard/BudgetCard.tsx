import { Pencil, Trash2, TriangleAlert } from 'lucide-react'
import { Card, CardHeader, CardTitle, CardAction, CardContent } from '@/components/ui/Card/Card'
import { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider } from '@/components/ui/Tooltip/Tooltip'
import { useCurrency } from '@/context/CurrencyContext'
import type { BudgetDto } from '@/api/budgets'
import { withIcon } from '@/api/reference'
import './BudgetCard.scss'

interface BudgetCardProps {
  budget: BudgetDto
  onEdit: (budget: BudgetDto) => void
  onDelete: (budget: BudgetDto) => void
  hasConflict?: boolean
}

function progressStatus(percentUsed: number): 'warning' | 'danger' | undefined {
  if (percentUsed >= 100) return 'danger'
  if (percentUsed >= 75) return 'warning'
  return undefined
}

export function BudgetCard({ budget, onEdit, onDelete, hasConflict }: BudgetCardProps) {
  const { currency } = useCurrency()
  const fmt = (n: number) =>
    new Intl.NumberFormat('en', { style: 'currency', currency }).format(n)

  const status = progressStatus(budget.percentUsed)
  const fillWidth = Math.min(budget.percentUsed, 100)

  const hasRollover = budget.rollover && budget.rolloverBalance !== 0

  return (
    <Card className="budget-card">
      <CardHeader>
        <div className="budget-card__title-row">
          {budget.categoryColor && (
            <span
              className="budget-card__swatch"
              style={{ background: budget.categoryColor }}
            />
          )}
          <div className="budget-card__title-group">
            <div className="budget-card__title-line">
              <CardTitle>{withIcon(budget.categoryIcon, budget.subcategoryName ?? budget.categoryName)}</CardTitle>
              {hasConflict && (
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger className="budget-card__conflict-icon">
                      <TriangleAlert size={14} />
                    </TooltipTrigger>
                    <TooltipContent>
                      Subcategory budget exceeds the parent category budget
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              )}
            </div>
            {budget.subcategoryName && (
              <span className="budget-card__parent-label">{budget.categoryName}</span>
            )}
          </div>
        </div>
        <CardAction>
          <button
            className="budget-card__action-btn"
            onClick={() => onEdit(budget)}
            aria-label="Edit budget"
          >
            <Pencil size={13} />
          </button>
          <button
            className="budget-card__action-btn budget-card__action-btn--destructive"
            onClick={() => onDelete(budget)}
            aria-label="Delete budget"
          >
            <Trash2 size={13} />
          </button>
        </CardAction>
      </CardHeader>

      <CardContent>
        <div className="budget-card__amounts">
          <div className="budget-card__amount-item">
            <span className="budget-card__amount-label">Spent</span>
            <span className="budget-card__amount-value" data-status={status}>
              {fmt(budget.spent)}
            </span>
          </div>
          <div className="budget-card__amount-item budget-card__amount-item--right">
            <span className="budget-card__amount-label">Budget</span>
            <span className="budget-card__amount-value">{fmt(budget.effectiveAmount)}</span>
          </div>
        </div>

        <div className="budget-card__bar-track">
          <div
            className="budget-card__bar-fill"
            style={{ width: `${fillWidth}%` }}
            data-status={status}
          />
        </div>

        <div className="budget-card__footer">
          <span
            className="budget-card__remaining"
            data-negative={budget.remaining < 0 || undefined}
          >
            {budget.remaining >= 0
              ? `${fmt(budget.remaining)} remaining`
              : `${fmt(Math.abs(budget.remaining))} over budget`}
          </span>

          {hasRollover && (
            <span
              className="budget-card__rollover-badge"
              data-negative={budget.rolloverBalance < 0 || undefined}
            >
              {budget.rolloverBalance >= 0
                ? `+${fmt(budget.rolloverBalance)} rollover`
                : `${fmt(budget.rolloverBalance)} carried`}
            </span>
          )}
        </div>

        {budget.rolloverCap != null && budget.rollover && (
          <p className="budget-card__cap-note">Cap: {fmt(budget.rolloverCap)}</p>
        )}
      </CardContent>
    </Card>
  )
}
