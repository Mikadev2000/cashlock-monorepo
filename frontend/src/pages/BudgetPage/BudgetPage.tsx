import { useMemo, useState } from 'react'
import { getYear, getMonth } from 'date-fns'
import { Plus, PiggyBank } from 'lucide-react'
import { Button } from '@/components/ui/Button/Button'
import { PeriodDropdown } from '@/components/ui/PeriodDropdown/PeriodDropdown'
import { DeleteConfirmationModal } from '@/components/ui/DeleteConfirmationModal/DeleteConfirmationModal'
import { BudgetModal } from '@/components/budgets/BudgetModal/BudgetModal'
import { BudgetCard } from '@/components/budgets/BudgetCard/BudgetCard'
import { useBudgets, useDeleteBudget } from '@/api/budgets'
import type { BudgetDto } from '@/api/budgets'
import './BudgetPage.scss'

export function BudgetPage() {
  const today = useMemo(() => new Date(), [])
  const [selectedPeriod, setSelectedPeriod] = useState({
    year: getYear(today),
    month: getMonth(today) + 1,
  })

  const { data: budgets = [], isLoading } = useBudgets(selectedPeriod.year, selectedPeriod.month)
  const { mutate: deleteBudget } = useDeleteBudget()

  const [addOpen, setAddOpen] = useState(false)
  const [editBudget, setEditBudget] = useState<BudgetDto | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<BudgetDto | null>(null)

  const budgetedCategoryIds = useMemo(
    () => budgets.filter((b) => b.subcategoryId == null).map((b) => b.categoryId),
    [budgets],
  )
  const budgetedSubcategoryIds = useMemo(
    () => budgets.filter((b) => b.subcategoryId != null).map((b) => b.subcategoryId as string),
    [budgets],
  )

  const categoryBudgetAmounts = useMemo(() => {
    const map = new Map<string, number>()
    for (const b of budgets) {
      if (b.subcategoryId == null) map.set(b.categoryId, Number(b.amount))
    }
    return map
  }, [budgets])

  function handleConfirmDelete() {
    if (!deleteTarget) return
    deleteBudget(deleteTarget.id)
    setDeleteTarget(null)
  }

  return (
    <div className="budget-page">
      <div className="budget-page__header">
        <div className="budget-page__header-top">
          <h1 className="budget-page__title">Budgets</h1>
          <div className="budget-page__actions">
            <PeriodDropdown selected={selectedPeriod} onSelect={setSelectedPeriod} />
            <Button size="sm" onClick={() => setAddOpen(true)}>
              <Plus size={14} />
              Add Budget
            </Button>
          </div>
        </div>
      </div>

      <div className="budget-page__content">
        {!isLoading && budgets.length === 0 ? (
          <div className="budget-page__empty">
            <PiggyBank size={40} className="budget-page__empty-icon" />
            <h3 className="budget-page__empty-title">No budgets yet</h3>
            <p className="budget-page__empty-text">
              Set monthly spending limits for your categories.
            </p>
            <Button size="sm" onClick={() => setAddOpen(true)}>
              <Plus size={14} />
              Add Budget
            </Button>
          </div>
        ) : (
          <div className="budget-page__grid">
            {budgets.map((budget) => (
              <BudgetCard
                key={budget.id}
                budget={budget}
                onEdit={setEditBudget}
                onDelete={setDeleteTarget}
                hasConflict={
                  budget.subcategoryId != null &&
                  categoryBudgetAmounts.has(budget.categoryId) &&
                  Number(budget.amount) > (categoryBudgetAmounts.get(budget.categoryId) ?? Infinity)
                }
              />
            ))}
          </div>
        )}
      </div>

      <BudgetModal
        open={addOpen}
        onOpenChange={setAddOpen}
        budgetedCategoryIds={budgetedCategoryIds}
        budgetedSubcategoryIds={budgetedSubcategoryIds}
      />

      <BudgetModal
        key={editBudget?.id ?? 'edit-budget'}
        open={editBudget !== null}
        onOpenChange={(open) => { if (!open) setEditBudget(null) }}
        initialData={editBudget ?? undefined}
        budgetedCategoryIds={budgetedCategoryIds}
        budgetedSubcategoryIds={budgetedSubcategoryIds}
      />

      <DeleteConfirmationModal
        open={deleteTarget !== null}
        onOpenChange={(open) => { if (!open) setDeleteTarget(null) }}
        onConfirm={handleConfirmDelete}
        itemLabel={deleteTarget ? (deleteTarget.subcategoryName ?? deleteTarget.categoryName) : ''}
        entityLabel="budgets"
      />
    </div>
  )
}
