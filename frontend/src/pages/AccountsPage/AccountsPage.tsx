import { useCallback, useMemo, useState } from 'react'
import { useNavigate } from 'react-router'
import { Plus, Pencil, Trash2, Wallet } from 'lucide-react'
import { AgGridReact } from 'ag-grid-react'
import {
  AllCommunityModule,
  ModuleRegistry,
  themeQuartz,
  type ColDef,
} from 'ag-grid-community'
import { Button } from '@/components/ui/Button/Button'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card/Card'
import { AccountModal } from '@/components/accounts/AccountModal/AccountModal'
import { AccountBudgetModal } from '@/components/accounts/AccountBudgetModal/AccountBudgetModal'
import { useAccounts, useArchiveAccount, ACCOUNT_TYPE_LABELS, type AccountDto } from '@/api/reference'
import { useAccountBudgets } from '@/api/accounts'
import { useCurrency } from '@/context/CurrencyContext'
import { getYear, getMonth } from 'date-fns'
import './AccountsPage.scss'

ModuleRegistry.registerModules([AllCommunityModule])

const agTheme = themeQuartz.withParams({
  backgroundColor: 'oklch(1 0 0)',
  foregroundColor: '#1c1c1c',
  headerTextColor: '#4e4e4e',
  borderColor: 'rgba(0, 0, 0, 0.3)',
  headerBackgroundColor: 'oklch(1 0 0)',
  rowHoverColor: 'oklch(0.97 0 0)',
  accentColor: 'oklch(0.43 0.12 142)',
  chromeBackgroundColor: 'oklch(1 0 0)',
  fontFamily: 'Inter Variable, Inter, sans-serif',
  fontSize: 12,
  rowHeight: 34,
  headerHeight: 42,
})

export function AccountsPage() {
  const navigate = useNavigate()
  const today = useMemo(() => new Date(), [])
  const { data: accounts = [], isLoading } = useAccounts()
  const { mutate: archiveAccount } = useArchiveAccount()
  const { data: budgets = [] } = useAccountBudgets(getYear(today), getMonth(today) + 1)
  const { currency } = useCurrency()

  const [addOpen, setAddOpen] = useState(false)
  const [editAccount, setEditAccount] = useState<AccountDto | null>(null)
  const [budgetAccount, setBudgetAccount] = useState<AccountDto | null>(null)

  const budgetMap = useMemo(() => {
    const m = new Map<string, { percentUsed: number; remaining: number }>()
    budgets.forEach(b => m.set(b.accountId, { percentUsed: b.percentUsed, remaining: b.remaining }))
    return m
  }, [budgets])

  const handleEdit = useCallback((account: AccountDto) => setEditAccount(account), [])
  const handleArchive = useCallback((id: string) => archiveAccount(id), [archiveAccount])

  const fmt = useCallback(
    (amount: number) =>
      new Intl.NumberFormat('en', { style: 'currency', currency }).format(amount),
    [currency],
  )

  const colDefs = useMemo<ColDef<AccountDto>[]>(() => [
    {
      headerName: 'Account',
      flex: 1,
      minWidth: 180,
      valueGetter: ({ data }) => data?.name ?? '',
      cellRenderer: ({ data }: { data: AccountDto | undefined }) => {
        if (!data) return null
        return (
          <div className="accounts-page__name-cell">
            <button
              type="button"
              className="accounts-page__name"
              onClick={(e) => { e.stopPropagation(); navigate(`/accounts/${data.id}`) }}
            >
              {data.name}
            </button>
            {data.isDefault && <span className="accounts-page__default-badge">Default</span>}
          </div>
        )
      },
    },
    {
      field: 'type',
      headerName: 'Type',
      width: 160,
      valueFormatter: ({ value }) => ACCOUNT_TYPE_LABELS[value as keyof typeof ACCOUNT_TYPE_LABELS] ?? value,
    },
    {
      field: 'institution',
      headerName: 'Institution',
      width: 140,
      valueFormatter: ({ value }) => (value as string | null) ?? '—',
    },
    {
      field: 'currentBalance',
      headerName: 'Balance',
      width: 130,
      valueFormatter: ({ value }) => fmt(value as number),
      cellClass: ({ value }) =>
        (value as number) >= 0 ? 'accounts-page__balance--positive' : 'accounts-page__balance--negative',
    },
    {
      headerName: 'Budget',
      width: 160,
      sortable: false,
      cellRenderer: ({ data }: { data: AccountDto | undefined }) => {
        if (!data) return null
        const budget = budgetMap.get(data.id)
        if (!budget) {
          return (
            <button
              className="accounts-page__budget-link"
              onClick={(e) => { e.stopPropagation(); setBudgetAccount(data) }}
            >
              + Set budget
            </button>
          )
        }
        const pct = Math.min(budget.percentUsed, 100)
        const over = budget.percentUsed > 100
        return (
          <button
            type="button"
            className="accounts-page__budget-cell"
            aria-label={`Edit budget for ${data.name}, ${budget.percentUsed.toFixed(0)}% used`}
            onClick={(e) => { e.stopPropagation(); setBudgetAccount(data) }}
          >
            <span className="accounts-page__budget-bar-track">
              <span
                className={`accounts-page__budget-bar-fill${over ? ' accounts-page__budget-bar-fill--over' : ''}`}
                style={{ width: `${pct}%` }}
              />
            </span>
            <span className={`accounts-page__budget-pct${over ? ' accounts-page__budget-pct--over' : ''}`}>
              {budget.percentUsed.toFixed(0)}%
            </span>
          </button>
        )
      },
    },
    {
      headerName: 'Actions',
      width: 100,
      sortable: false,
      filter: false,
      resizable: false,
      cellRenderer: ({ data }: { data: AccountDto | undefined }) => {
        if (!data) return null
        return (
          <div className="accounts-page__actions-cell">
            <button
              className="accounts-page__action-btn"
              onClick={(e) => { e.stopPropagation(); handleEdit(data) }}
              aria-label="Edit"
            >
              <Pencil size={13} />
            </button>
            <button
              className="accounts-page__action-btn accounts-page__action-btn--destructive"
              onClick={(e) => { e.stopPropagation(); handleArchive(data.id) }}
              aria-label="Archive"
            >
              <Trash2 size={13} />
            </button>
          </div>
        )
      },
    },
  ], [handleEdit, handleArchive, fmt, budgetMap, navigate])

  const defaultColDef = useMemo(() => ({
    sortable: true,
    resizable: true,
    filter: false,
    suppressHeaderFilterButton: true,
  }), [])

  return (
    <div className="accounts-page">
      <div className="accounts-page__background" aria-hidden="true" />

      <div className="accounts-page__header">
        <div className="accounts-page__header-top">
          <h1 className="accounts-page__title">Accounts</h1>
          <div className="accounts-page__actions">
            <Button size="sm" onClick={() => setAddOpen(true)}>
              <Plus size={14} />
              Add Account
            </Button>
          </div>
        </div>
      </div>

      <div className="accounts-page__content">
        <Card className="accounts-page__grid">
          <CardHeader>
            <CardTitle>Accounts</CardTitle>
          </CardHeader>
          <CardContent>
            {!isLoading && accounts.length === 0 ? (
              <div className="accounts-page__empty">
                <Wallet size={40} className="accounts-page__empty-icon" />
                <h3 className="accounts-page__empty-title">No accounts yet</h3>
                <p className="accounts-page__empty-text">Add your first account to get started.</p>
                <Button variant="outline" size="sm" onClick={() => setAddOpen(true)}>
                  <Plus size={14} />
                  Add Account
                </Button>
              </div>
            ) : (
              <AgGridReact<AccountDto>
                rowData={accounts}
                columnDefs={colDefs}
                defaultColDef={defaultColDef}
                theme={agTheme}
                domLayout="autoHeight"
                loading={isLoading}
              />
            )}
          </CardContent>
        </Card>
      </div>

      <AccountModal open={addOpen} onOpenChange={setAddOpen} />

      <AccountModal
        key={editAccount?.id ?? 'edit-account'}
        open={editAccount !== null}
        onOpenChange={(open) => { if (!open) setEditAccount(null) }}
        initialData={editAccount ?? undefined}
      />

      {budgetAccount && (
        <AccountBudgetModal
          key={budgetAccount.id}
          open={budgetAccount !== null}
          onOpenChange={(open) => { if (!open) setBudgetAccount(null) }}
          account={budgetAccount}
          existingBudget={budgets.find(b => b.accountId === budgetAccount.id)}
        />
      )}
    </div>
  )
}
