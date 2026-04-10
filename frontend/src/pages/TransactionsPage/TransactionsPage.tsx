import { useCallback, useMemo, useState } from 'react'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { AgGridReact } from 'ag-grid-react'
import {
  AllCommunityModule,
  ModuleRegistry,
  themeQuartz,
  type ColDef,
} from 'ag-grid-community'
import { format, parseISO } from 'date-fns'
import { cn } from '@/lib/utils'
import { Card } from '@/components/ui/Card/Card'
import { Button } from '@/components/ui/Button/Button'
import { Separator } from '@/components/ui/Separator/Separator'
import { Tabs, TabsList, TabsTrigger, TabsPanel } from '@/components/ui/Tabs/Tabs'
import { InputFloatingFilter } from '@/components/transactions/InputFloatingFilter/InputFloatingFilter'
import { SetFilter } from '@/components/transactions/SetFloatingFilter/SetFilter'
import { SetFloatingFilter } from '@/components/transactions/SetFloatingFilter/SetFloatingFilter'
import { TransactionModal } from '@/components/transactions/TransactionModal/TransactionModal'
import { DeleteConfirmationModal } from '@/components/ui/DeleteConfirmationModal/DeleteConfirmationModal'
import { useDeleteTransaction, useTransactions } from '@/api/transactions'
import { useCurrency } from '@/context/CurrencyContext'
import type { Transaction } from '@/types/transaction'
import './TransactionsPage.scss'

const MOCK_TRANSACTIONS: Transaction[] = [
  { id: 'mock-1', date: '2026-04-08', type: 'DEBIT', amount: 45.50, currency: 'GBP', categoryName: 'Food & Drink', subcategoryName: 'Restaurants', brandName: 'Dishoom', locationName: null, cardName: 'Monzo', toCardName: null, description: 'Dinner with friends' },
  { id: 'mock-2', date: '2026-04-07', type: 'DEBIT', amount: 89.99, currency: 'GBP', categoryName: 'Shopping', subcategoryName: 'Clothing', brandName: 'ASOS', locationName: null, cardName: 'Amex', toCardName: null, description: null },
  { id: 'mock-3', date: '2026-04-06', type: 'DEBIT', amount: 62.30, currency: 'GBP', categoryName: 'Transport', subcategoryName: 'Fuel', brandName: 'BP', locationName: null, cardName: 'Monzo', toCardName: null, description: null },
  { id: 'mock-4', date: '2026-04-05', type: 'CREDIT', amount: 2800.00, currency: 'GBP', categoryName: 'Income', subcategoryName: null, brandName: null, locationName: null, cardName: 'Monzo', toCardName: null, description: 'Monthly salary' },
  { id: 'mock-5', date: '2026-04-04', type: 'DEBIT', amount: 34.17, currency: 'GBP', categoryName: 'Food & Drink', subcategoryName: 'Groceries', brandName: 'Tesco', locationName: null, cardName: 'Amex', toCardName: null, description: null },
  { id: 'mock-6', date: '2026-04-03', type: 'DEBIT', amount: 15.99, currency: 'GBP', categoryName: 'Entertainment', subcategoryName: 'Subscriptions', brandName: 'Netflix', locationName: null, cardName: 'Amex', toCardName: null, description: null },
  { id: 'mock-7', date: '2026-04-02', type: 'TRANSFER', amount: 500.00, currency: 'GBP', categoryName: null, subcategoryName: null, brandName: null, locationName: null, cardName: 'Monzo', toCardName: 'Savings', description: 'Monthly savings' },
  { id: 'mock-8', date: '2026-04-01', type: 'DEBIT', amount: 87.50, currency: 'GBP', categoryName: 'Bills', subcategoryName: 'Utilities', brandName: 'British Gas', locationName: null, cardName: 'Monzo', toCardName: null, description: null },
  { id: 'mock-9', date: '2026-03-30', type: 'DEBIT', amount: 4.75, currency: 'GBP', categoryName: 'Food & Drink', subcategoryName: 'Coffee', brandName: 'Costa', locationName: null, cardName: 'Monzo', toCardName: null, description: null },
  { id: 'mock-10', date: '2026-03-28', type: 'DEBIT', amount: 25.99, currency: 'GBP', categoryName: 'Health', subcategoryName: 'Gym', brandName: 'PureGym', locationName: null, cardName: 'Amex', toCardName: null, description: null },
]

ModuleRegistry.registerModules([AllCommunityModule])

const agTheme = themeQuartz.withParams({
  backgroundColor: 'oklch(1 0 0)',
  foregroundColor: '#1c1c1c',
  headerTextColor: '#4e4e4e',
  borderColor: 'rgba(0, 0, 0, 0.3)',
  headerBackgroundColor: 'oklch(1 0 0)',
  rowHoverColor: 'oklch(0.91 0.04 140)',
  accentColor: 'oklch(0.43 0.12 142)',
  chromeBackgroundColor: 'oklch(1 0 0)',
  fontFamily: 'Inter Variable, Inter, sans-serif',
  fontSize: 12,
  rowHeight: 44,
  headerHeight: 42,
})

export function TransactionsPage() {
  const { data: transactions, isLoading } = useTransactions()
  const { currency } = useCurrency()
  const [modalOpen, setModalOpen] = useState(false)
  const [editTx, setEditTx] = useState<Transaction | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Transaction | null>(null)
  const { mutate: mutateDelete } = useDeleteTransaction()
  const [mockRows, setMockRows] = useState<Transaction[]>(MOCK_TRANSACTIONS)

  const isMock = !isLoading && !transactions?.length
  const rowData = isMock ? mockRows : (transactions ?? [])

  const handleDelete = useCallback(
    (id: string) => {
      if (isMock) {
        setMockRows((rows) => rows.filter((r) => r.id !== id))
      } else {
        mutateDelete(id)
      }
    },
    [isMock, mutateDelete],
  )

  const handleMockSave = useCallback((tx: Transaction) => {
    setMockRows((rows) => {
      const exists = rows.some((r) => r.id === tx.id)
      return exists ? rows.map((r) => r.id === tx.id ? tx : r) : [tx, ...rows]
    })
  }, [])

  const lastSynced = useMemo(() => {
    if (!rowData.length) return '—'
    const latest = rowData.reduce((a, b) => (a.date > b.date ? a : b))
    return format(parseISO(latest.date), 'dd MMM yyyy')
  }, [rowData])

  const columnDefs = useMemo<ColDef<Transaction>[]>(
    () => [
      {
        field: 'date',
        headerName: 'Date',
        filter: 'agDateColumnFilter',
        floatingFilter: true,
        floatingFilterComponent: InputFloatingFilter,
        sort: 'desc',
        width: 120,
        valueFormatter: ({ value }) =>
          value ? format(parseISO(value as string), 'dd MMM yyyy') : '—',
        filterParams: {
          comparator: (filterDate: Date, cellValue: string) => {
            if (!cellValue) return -1
            const d = parseISO(cellValue)
            if (d < filterDate) return -1
            if (d > filterDate) return 1
            return 0
          },
        },
      },
      {
        field: 'categoryName',
        headerName: 'Category',
        filter: SetFilter,
        floatingFilter: true,
        floatingFilterComponent: SetFloatingFilter,
        valueFormatter: ({ value }) => (value as string | null) ?? '—',
        width: 110,
      },
      {
        field: 'subcategoryName',
        headerName: 'Subcategory',
        filter: SetFilter,
        floatingFilter: true,
        floatingFilterComponent: SetFloatingFilter,
        valueFormatter: ({ value }) => (value as string | null) ?? '—',
        width: 120,
      },
      {
        field: 'brandName',
        headerName: 'Brand',
        filter: SetFilter,
        floatingFilter: true,
        floatingFilterComponent: SetFloatingFilter,
        valueFormatter: ({ value }) => (value as string | null) ?? '—',
        width: 110,
      },
      {
        field: 'locationName',
        headerName: 'Location',
        filter: SetFilter,
        floatingFilter: true,
        floatingFilterComponent: SetFloatingFilter,
        valueFormatter: ({ value }) => (value as string | null) ?? '—',
        width: 110,
      },
      {
        field: 'description',
        headerName: 'Description',
        filter: 'agTextColumnFilter',
        floatingFilter: true,
        floatingFilterComponent: InputFloatingFilter,
        valueFormatter: ({ value }) => (value as string | null) ?? '—',
        flex: 1,
        minWidth: 140,
      },
      {
        field: 'cardName',
        headerName: 'Card',
        filter: SetFilter,
        floatingFilter: true,
        floatingFilterComponent: SetFloatingFilter,
        width: 140,
        cellRenderer: ({ data }: { data: Transaction | undefined }) => {
          if (!data) return null
          if (data.type === 'TRANSFER' && data.toCardName) {
            return `${data.cardName ?? '—'} → ${data.toCardName}`
          }
          return data.cardName ?? '—'
        },
      },
      {
        field: 'amount',
        headerName: 'Amount',
        filter: 'agNumberColumnFilter',
        floatingFilter: true,
        floatingFilterComponent: InputFloatingFilter,
        type: 'numericColumn',
        cellStyle: { textAlign: 'left' },
        headerClass: 'ag-left-aligned-header',
        width: 130,
        cellRenderer: ({ data }: { data: Transaction | undefined }) => {
          if (!data) return null
          const formatted = new Intl.NumberFormat('en', {
            style: 'currency',
            currency,
          }).format(data.amount)
          const sign = data.type === 'CREDIT' ? '+' : data.type === 'DEBIT' ? '−' : ''
          return (
            <span className={cn(
              'transactions-page__amount',
              data.type === 'CREDIT' && 'transactions-page__amount--credit',
              data.type === 'DEBIT' && 'transactions-page__amount--debit',
            )}>
              {sign}{formatted}
            </span>
          )
        },
      },
      {
        colId: 'actions',
        headerName: 'Actions',
        sortable: false,
        resizable: false,
        filter: false,
        width: 100,
        cellRenderer: ({ data }: { data: Transaction | undefined }) => {
          if (!data) return null
          return (
            <div className="transactions-page__actions-cell">
              <button
                className="transactions-page__action-btn"
                onClick={() => setEditTx(data)}
                aria-label="Edit"
              >
                <Pencil size={14} />
              </button>
              <button
                className="transactions-page__action-btn transactions-page__action-btn--destructive"
                onClick={() => setDeleteTarget(data)}
                aria-label="Delete"
              >
                <Trash2 size={14} />
              </button>
            </div>
          )
        },
      },
    ],
    [handleDelete, currency],
  )

  return (
    <div className="transactions-page">
      <Tabs defaultValue="overview">
        <div className="transactions-page__header">
          <div className="transactions-page__header-top">
            <h1 className="transactions-page__title">Transactions</h1>
            <div className="transactions-page__actions">
              <Button size="sm" onClick={() => setModalOpen(true)}>
                <Plus size={14} />
                Add Transaction
              </Button>
            </div>
          </div>
          <div className="transactions-page__meta">
            <div className="transactions-page__meta-item">
              <span className="transactions-page__meta-label">Account</span>
              <span className="transactions-page__meta-value">All Cards</span>
            </div>
            <div className="transactions-page__meta-item">
              <span className="transactions-page__meta-label">Period</span>
              <span className="transactions-page__meta-value">Last 30 days</span>
            </div>
            <div className="transactions-page__meta-item">
              <span className="transactions-page__meta-label">Last Synced</span>
              <span className="transactions-page__meta-value">{lastSynced}</span>
            </div>
          </div>
          <TabsList>
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="calendar">Calendar</TabsTrigger>
            <TabsTrigger value="timeline">Timeline</TabsTrigger>
            <TabsTrigger value="recurring">Recurring</TabsTrigger>
          </TabsList>
        </div>

        <TabsPanel value="overview">
          <Card className="transactions-page__grid">
            <AgGridReact
              rowData={rowData}
              columnDefs={columnDefs}
              theme={agTheme}
              domLayout="autoHeight"
              loading={isLoading}
              defaultColDef={{
                sortable: true,
                resizable: true,
                filter: true,
                suppressFloatingFilterButton: true,
                suppressHeaderFilterButton: true,
              }}
            />
          </Card>
        </TabsPanel>

        <TabsPanel value="calendar">
          <div className="transactions-page__placeholder">Calendar view coming soon</div>
        </TabsPanel>

        <TabsPanel value="timeline">
          <div className="transactions-page__placeholder">Timeline view coming soon</div>
        </TabsPanel>

        <TabsPanel value="recurring">
          <div className="transactions-page__placeholder">Recurring view coming soon</div>
        </TabsPanel>
      </Tabs>

      <TransactionModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        onSave={isMock ? handleMockSave : undefined}
      />
      <TransactionModal
        key={editTx?.id ?? 'edit-tx'}
        open={editTx !== null}
        onOpenChange={(o) => { if (!o) setEditTx(null) }}
        initialData={editTx ?? undefined}
        onSave={isMock ? handleMockSave : undefined}
      />
      <DeleteConfirmationModal
        open={deleteTarget !== null}
        onOpenChange={(open) => { if (!open) setDeleteTarget(null) }}
        itemLabel={deleteTarget
          ? [
              format(parseISO(deleteTarget.date), 'dd MMM yyyy'),
              deleteTarget.categoryName,
              deleteTarget.cardName,
            ].filter(Boolean).join(', ')
          : ''}
        entityLabel="transactions"
        onConfirm={() => {
          if (deleteTarget) {
            handleDelete(deleteTarget.id)
            setDeleteTarget(null)
          }
        }}
      />
    </div>
  )
}
