import { useMemo, useState } from 'react'
import { Plus, PiggyBank, Wallet } from 'lucide-react'
import { Button } from '@/components/ui/Button/Button'
import { PeriodDropdown } from '@/components/ui/PeriodDropdown/PeriodDropdown'
import { Tabs, TabsList, TabsTrigger, TabsPanel } from '@/components/ui/Tabs/Tabs'
import { DeleteConfirmationModal } from '@/components/ui/DeleteConfirmationModal/DeleteConfirmationModal'
import { BudgetModal } from './components/BudgetModal/BudgetModal'
import { BudgetCard } from './components/BudgetCard/BudgetCard'
import { AccountBudgetModal } from '@/components/AccountBudgetModal/AccountBudgetModal'
import { useBudgets, useDeleteBudget } from '@/api/budgets'
import { useAccountBudgets } from '@/api/accounts'
import { useAccounts } from '@/api/reference'
import type { BudgetDto } from '@/api/budgets'
import type { AccountDto } from '@/api/reference'
import { Stack } from '@/components/layout/Stack/Stack'
import { usePayPeriod } from '@/hooks/usePayPeriod'
import type { PeriodKey } from '@/lib/periods'
import './BudgetPage.scss'

export function BudgetPage() {
  const { current } = usePayPeriod()
  // null follows the current period, so it stays right once settings load or change.
  const [pickedPeriod, setSelectedPeriod] = useState<PeriodKey | null>(null)
  const selectedPeriod = pickedPeriod ?? current

  const { data: budgets = [], isLoading } = useBudgets(selectedPeriod.year, selectedPeriod.month)
  const { mutate: deleteBudget } = useDeleteBudget()

  const { data: accounts = [] } = useAccounts()
  const { data: accountBudgets = [], isLoading: isLoadingAccountBudgets } = useAccountBudgets(
    selectedPeriod.year,
    selectedPeriod.month,
  )

  const [activeTab, setActiveTab] = useState<'categories' | 'accounts'>('categories')
  const [addOpen, setAddOpen] = useState(false)
  const [editBudget, setEditBudget] = useState<BudgetDto | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<BudgetDto | null>(null)
  const [budgetAccount, setBudgetAccount] = useState<AccountDto | null>(null)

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

  const accountBudgetMap = useMemo(() => {
    const m = new Map(accountBudgets.map(b => [b.accountId, b]))
    return m
  }, [accountBudgets])

  function handleConfirmDelete() {
    if (!deleteTarget) return
    deleteBudget(deleteTarget.id)
    setDeleteTarget(null)
  }

  return (
    <Stack direction="column" gap={0} className="budget-page">
      <div className="budget-page__background" aria-hidden="true" />

      <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as 'categories' | 'accounts')}>
        <Stack direction="column" gap="var(--cl-size-space-6)" className="budget-page__header">
          <Stack justifyContent="space-between" alignItems="flex-start" gap="var(--cl-size-space-3)" className="budget-page__header-top">
            <h1 className="budget-page__title">Budgets</h1>
            <Stack alignItems="center" gap="var(--cl-size-space-2)" className="budget-page__actions">
              <PeriodDropdown selected={selectedPeriod} onSelect={setSelectedPeriod} />
              {activeTab === 'categories' ? (
                <Button size="sm" onClick={() => setAddOpen(true)}>
                  <Plus size={14} />
                  Add Budget
                </Button>
              ) : (
                <Button size="sm" onClick={() => {
                  const unbudgeted = accounts.find(a => !accountBudgetMap.has(a.id))
                  setBudgetAccount(unbudgeted ?? accounts[0] ?? null)
                }}>
                  <Plus size={14} />
                  Add Account Budget
                </Button>
              )}
            </Stack>
          </Stack>
          <TabsList variant="line">
            <TabsTrigger value="categories">Category Budgets</TabsTrigger>
            <TabsTrigger value="accounts">Account Budgets</TabsTrigger>
          </TabsList>
        </Stack>

        <TabsPanel value="categories">
          <div className="budget-page__content">
            {!isLoading && budgets.length === 0 ? (
              <div className="budget-page__empty">
                <PiggyBank size={40} className="budget-page__empty-icon" />
                <h3 className="budget-page__empty-title">No category budgets yet</h3>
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
        </TabsPanel>

        <TabsPanel value="accounts">
          <div className="budget-page__content">
            {!isLoadingAccountBudgets && accountBudgets.length === 0 ? (
              <div className="budget-page__empty">
                <Wallet size={40} className="budget-page__empty-icon" />
                <h3 className="budget-page__empty-title">No account budgets yet</h3>
                <p className="budget-page__empty-text">
                  Set spending limits or savings targets for your accounts.
                </p>
              </div>
            ) : (
              <div className="budget-page__account-budgets">
                {accountBudgets.map((ab) => {
                  const pct = Math.min(ab.percentUsed, 100)
                  const over = ab.percentUsed > 100
                  const account = accounts.find(a => a.id === ab.accountId)
                  return (
                    <div key={ab.id} className="budget-page__account-budget-card">
                      <div className="budget-page__account-budget-header">
                        {/* Its ::after stretches over the card, so the whole card stays clickable */}
                        <button
                          type="button"
                          className="budget-page__account-budget-name"
                          disabled={!account}
                          onClick={() => account && setBudgetAccount(account)}
                        >
                          {ab.accountName}
                        </button>
                        <span className="budget-page__account-budget-type">
                          {ab.budgetType === 'SAVINGS_TARGET' ? 'Savings Target' : 'Spending Limit'}
                          {' · '}
                          {ab.period === 'WEEKLY' ? 'Weekly' : 'Monthly'}
                        </span>
                      </div>
                      <div className="budget-page__account-budget-bar-track">
                        <div
                          className={`budget-page__account-budget-bar-fill${over ? ' budget-page__account-budget-bar-fill--over' : ''}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <div className="budget-page__account-budget-meta">
                        <span className={`budget-page__account-budget-pct${over ? ' budget-page__account-budget-pct--over' : ''}`}>
                          {ab.percentUsed.toFixed(0)}% used
                        </span>
                        <span className="budget-page__account-budget-remaining">
                          {ab.remaining >= 0
                            ? `£${ab.remaining.toFixed(2)} remaining of £${ab.amount.toFixed(2)}`
                            : `£${Math.abs(ab.remaining).toFixed(2)} over limit`}
                        </span>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </TabsPanel>
      </Tabs>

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

      {budgetAccount && (
        <AccountBudgetModal
          key={budgetAccount.id}
          open={budgetAccount !== null}
          onOpenChange={(open) => { if (!open) setBudgetAccount(null) }}
          account={budgetAccount}
          existingBudget={accountBudgetMap.get(budgetAccount.id)}
        />
      )}
    </Stack>
  )
}
