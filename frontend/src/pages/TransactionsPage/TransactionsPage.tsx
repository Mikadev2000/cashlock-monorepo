import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router'
import { Pencil, Plus, Repeat, Trash2 } from 'lucide-react'
import { AgGridReact } from 'ag-grid-react'
import {
  AllCommunityModule,
  ModuleRegistry,
  themeQuartz,
  type ColDef,
  type GridApi,
} from 'ag-grid-community'
import { addDays, format, parseISO, subDays } from 'date-fns'
import { cn } from '@/lib/utils'
import { Card, CardHeader, CardTitle } from '@/components/ui/Card/Card'
import { Button } from '@/components/ui/Button/Button'
import { Tabs, TabsList, TabsTrigger, TabsPanel } from '@/components/ui/Tabs/Tabs'
import { InputFloatingFilter } from '@/components/transactions/InputFloatingFilter/InputFloatingFilter'
import { DateFloatingFilter } from '@/components/transactions/DateFloatingFilter/DateFloatingFilter'
import { SetFilter } from '@/components/transactions/SetFloatingFilter/SetFilter'
import { SetFloatingFilter } from '@/components/transactions/SetFloatingFilter/SetFloatingFilter'
import { TransactionModal } from '@/components/transactions/TransactionModal/TransactionModal'
import { DeleteConfirmationModal } from '@/components/ui/DeleteConfirmationModal/DeleteConfirmationModal'
import { useDeleteTransaction, useTransactions } from '@/api/transactions'
import { useCategoryIconMap, useAccounts, withIcon } from '@/api/reference'
import { useCurrency } from '@/context/CurrencyContext'
import { AccountDropdown } from '@/components/ui/AccountDropdown/AccountDropdown'
import type { Transaction } from '@/types/transaction'
import './TransactionsPage.scss'

ModuleRegistry.registerModules([AllCommunityModule])

const WINDOW_DAYS = 90

const HEADER_WIDTHS = [30, 55, 78, 38, 55, 70, 30, 48, 45]
const DATA_ROW_WIDTHS = [
  [55, 62, 48, 55, 70, 80, 58, 52, 0],
  [55, 72, 55, 38, 62, 65, 65, 52, 0],
  [55, 55, 68, 55, 48, 90, 72, 52, 0],
  [55, 62, 48, 45, 55, 75, 58, 52, 0],
  [55, 72, 62, 38, 62, 55, 65, 52, 0],
  [55, 55, 55, 55, 70, 85, 72, 52, 0],
  [55, 62, 68, 45, 48, 70, 58, 52, 0],
  [55, 72, 48, 55, 55, 60, 65, 52, 0],
]

function TransactionTableSkeleton() {
  return (
    <div className="transactions-page__skeleton">
      <div className="transactions-page__skeleton-row transactions-page__skeleton-row--header">
        {HEADER_WIDTHS.map((w, i) => (
          <div key={i} className="transactions-page__skeleton-cell">
            <div className="transactions-page__skeleton-bar" style={{ width: w }} />
          </div>
        ))}
      </div>
      <div className="transactions-page__skeleton-row transactions-page__skeleton-row--filter">
        {HEADER_WIDTHS.map((_, i) => (
          <div key={i} className="transactions-page__skeleton-cell">
            {i < HEADER_WIDTHS.length - 1 && (
              <div className="transactions-page__skeleton-bar transactions-page__skeleton-bar--filter" />
            )}
          </div>
        ))}
      </div>
      {DATA_ROW_WIDTHS.map((cols, row) => (
        <div key={row} className="transactions-page__skeleton-row transactions-page__skeleton-row--data">
          {cols.map((w, i) => (
            <div key={i} className="transactions-page__skeleton-cell">
              {w > 0 && (
                <div className="transactions-page__skeleton-bar" style={{ width: w }} />
              )}
            </div>
          ))}
        </div>
      ))}
    </div>
  )
}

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
  const { currency } = useCurrency()
  const [searchParams, setSearchParams] = useSearchParams()
  const today = useMemo(() => new Date(), [])
  const toKey = useMemo(() => format(addDays(today, 30), 'yyyy-MM-dd'), [today])

  const [windowDays, setWindowDays] = useState(WINDOW_DAYS)
  const fromKey = useMemo(
    () => format(subDays(today, windowDays), 'yyyy-MM-dd'),
    [today, windowDays],
  )

  const { data: transactions, isLoading, isFetching } = useTransactions({ from: fromKey, to: toKey })
  const { catIconMap, subIconMap } = useCategoryIconMap()
  const { data: accountsData = [] } = useAccounts()
  const accountOptions = useMemo(
    () => [...accountsData].sort((a, b) => a.name.localeCompare(b.name)),
    [accountsData],
  )

  const [selectedAccountId, setSelectedAccountId] = useState<string | null>(null)
  const [modalOpen, setModalOpen] = useState(false)
  const [editTx, setEditTx] = useState<Transaction | null>(null)
  const [repeatTx, setRepeatTx] = useState<Transaction | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Transaction | null>(null)
  const { mutate: mutateDelete } = useDeleteTransaction()
  const gridApiRef = useRef<GridApi | null>(null)
  const [displayedCount, setDisplayedCount] = useState<number>(0)
  const [dateRange, setDateRange] = useState<{ min: string; max: string } | null>(null)
  const [filteredTotals, setFilteredTotals] = useState<{ expenses: number; income: number; transfers: number } | null>(null)

  const rowData = useMemo(() => transactions ?? [], [transactions])

  const computeRange = (rows: Transaction[]): { min: string; max: string } | null => {
    if (!rows.length) return null
    let min = rows[0].date
    let max = rows[0].date
    for (const r of rows) {
      if (r.date < min) min = r.date
      if (r.date > max) max = r.date
    }
    return { min, max }
  }

  const updateGridStats = useCallback((api: GridApi) => {
    const visible: Transaction[] = []
    api.forEachNodeAfterFilter((node) => { if (node.data) visible.push(node.data) })
    setDisplayedCount(visible.length)
    setDateRange(computeRange(visible))

    if (api.isAnyFilterPresent() && visible.length > 0) {
      const totals = visible.reduce(
        (acc, tx) => {
          if (tx.type === 'EXPENSE') acc.expenses += tx.amount
          else if (tx.type === 'INCOME') acc.income += tx.amount
          else if (tx.type === 'TRANSFER') acc.transfers += tx.amount
          return acc
        },
        { expenses: 0, income: 0, transfers: 0 },
      )
      setFilteredTotals(totals)
    } else {
      setFilteredTotals(null)
    }
  }, [])

  useEffect(() => {
    if (gridApiRef.current) {
      updateGridStats(gridApiRef.current)
    } else {
      setDisplayedCount(rowData.length)
      setDateRange(computeRange(rowData))
    }
  }, [rowData, updateGridStats])

  const handleDelete = useCallback(
    (id: string) => { mutateDelete(id) },
    [mutateDelete],
  )

  const lastSynced = useMemo(() => {
    if (!rowData.length) return '—'
    const latest = rowData.reduce((a, b) => (a.date > b.date ? a : b))
    return format(parseISO(latest.date), 'dd MMM yyyy')
  }, [rowData])

  const fmt = useCallback(
    (n: number) => new Intl.NumberFormat('en', { style: 'currency', currency }).format(Math.abs(n)),
    [currency],
  )

  const periodLabel = `Last ${windowDays} days`

  const columnDefs = useMemo<ColDef<Transaction>[]>(
    () => [
      {
        field: 'date',
        headerName: 'Date',
        filter: 'agDateColumnFilter',
        floatingFilter: true,
        floatingFilterComponent: DateFloatingFilter,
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
        valueFormatter: ({ value }) => {
          const name = value as string | null
          return name ? withIcon(catIconMap.get(name), name) : '—'
        },
        width: 110,
      },
      {
        field: 'subcategoryName',
        headerName: 'Subcategory',
        filter: SetFilter,
        floatingFilter: true,
        floatingFilterComponent: SetFloatingFilter,
        valueFormatter: ({ value }) => {
          const name = value as string | null
          return name ? withIcon(subIconMap.get(name), name) : '—'
        },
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
          const sign = data.type === 'INCOME' ? '+' : data.type === 'EXPENSE' ? '−' : ''
          return (
            <span className={cn(
              'transactions-page__amount',
              data.type === 'INCOME' && 'transactions-page__amount--credit',
              data.type === 'EXPENSE' && 'transactions-page__amount--debit',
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
        width: 130,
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
                className="transactions-page__action-btn"
                onClick={() => setRepeatTx(data)}
                aria-label="Repeat"
              >
                <Repeat size={14} />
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
    [currency, catIconMap, subIconMap],
  )

  return (
    <div className="transactions-page">
      <Tabs defaultValue="overview">
        <div className="transactions-page__header">
          <div className="transactions-page__header-top">
            <h1 className="transactions-page__title">Transactions</h1>
            <div className="transactions-page__actions">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setWindowDays(d => d + WINDOW_DAYS)}
                disabled={isFetching}
              >
                Load older 90 days
              </Button>
              <Button size="sm" onClick={() => setModalOpen(true)} className="transactions-page__add-btn">
                <Plus size={14} />
                Add Transaction
              </Button>
            </div>
          </div>
          <div className="transactions-page__meta">
            <div className="transactions-page__meta-item">
              <span className="transactions-page__meta-label">Account</span>
              <AccountDropdown
                accounts={accountOptions}
                selectedId={selectedAccountId}
                onSelect={setSelectedAccountId}
              />
            </div>
            <div className="transactions-page__meta-item">
              <span className="transactions-page__meta-label">Period</span>
              <span className="transactions-page__meta-value">{periodLabel}</span>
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
            <CardHeader>
              <CardTitle>
                Transactions
                {dateRange && (
                  <span className="transactions-page__grid-count">
                    {`${displayedCount} transaction${displayedCount !== 1 ? 's' : ''} between ${format(parseISO(dateRange.min), 'dd MMM yyyy')} and ${format(parseISO(dateRange.max), 'dd MMM yyyy')}`}
                  </span>
                )}
              </CardTitle>
            </CardHeader>
            {isLoading ? (
              <TransactionTableSkeleton />
            ) : (
              <AgGridReact
                rowData={rowData}
                columnDefs={columnDefs}
                theme={agTheme}
                domLayout="autoHeight"
                defaultColDef={{
                  sortable: true,
                  resizable: true,
                  filter: true,
                  suppressFloatingFilterButton: true,
                  suppressHeaderFilterButton: true,
                }}
                onGridReady={(params) => {
                  gridApiRef.current = params.api
                  const categoryParam = searchParams.get('category')
                  const subcategoryParam = searchParams.get('subcategory')
                  const dateParam = searchParams.get('date')
                  const dateFromParam = searchParams.get('dateFrom')
                  const dateToParam = searchParams.get('dateTo')
                  if (categoryParam || subcategoryParam || dateParam || dateFromParam) {
                    const filterModel: Record<string, unknown> = {}
                    if (categoryParam) filterModel.categoryName = { values: [categoryParam] }
                    if (subcategoryParam) filterModel.subcategoryName = { values: [subcategoryParam] }
                    if (dateFromParam && dateToParam) {
                      filterModel.date = {
                        filterType: 'date',
                        type: 'inRange',
                        dateFrom: `${dateFromParam} 00:00:00`,
                        dateTo: `${dateToParam} 23:59:59`,
                      }
                    } else if (dateParam) {
                      filterModel.date = {
                        filterType: 'date',
                        type: 'equals',
                        dateFrom: `${dateParam} 00:00:00`,
                        dateTo: null,
                      }
                    }
                    params.api.setFilterModel(filterModel)
                    setSearchParams({}, { replace: true })
                  }
                  updateGridStats(params.api)
                }}
                onFilterChanged={(params) => {
                  updateGridStats(params.api)
                }}
              />
            )}
            {filteredTotals && (
              <div className="transactions-page__totals-row">
                <span className="transactions-page__totals-label">Totals ({displayedCount})</span>
                <div className="transactions-page__totals-amounts">
                  {filteredTotals.expenses > 0 && (
                    <span className="transactions-page__totals-item transactions-page__totals-item--debit">
                      −{fmt(filteredTotals.expenses)}
                    </span>
                  )}
                  {filteredTotals.income > 0 && (
                    <span className="transactions-page__totals-item transactions-page__totals-item--credit">
                      +{fmt(filteredTotals.income)}
                    </span>
                  )}
                  {filteredTotals.transfers > 0 && (
                    <span className="transactions-page__totals-item">
                      {fmt(filteredTotals.transfers)} transferred
                    </span>
                  )}
                  <span className={cn(
                    'transactions-page__totals-item transactions-page__totals-item--net',
                    filteredTotals.income - filteredTotals.expenses >= 0
                      ? 'transactions-page__totals-item--credit'
                      : 'transactions-page__totals-item--debit',
                  )}>
                    Net {fmt(filteredTotals.income - filteredTotals.expenses)}
                  </span>
                </div>
              </div>
            )}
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
      />
      <TransactionModal
        key={editTx?.id ?? 'edit-tx'}
        open={editTx !== null}
        onOpenChange={(o) => { if (!o) setEditTx(null) }}
        initialData={editTx ?? undefined}
      />
      <TransactionModal
        key={repeatTx?.id ? `repeat-${repeatTx.id}` : 'repeat-tx'}
        open={repeatTx !== null}
        onOpenChange={(o) => { if (!o) setRepeatTx(null) }}
        initialData={repeatTx ?? undefined}
        forceCreate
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
