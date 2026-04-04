import { useMemo, useState } from 'react'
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
import { FloatingFilter } from '@/components/transactions/FloatingFilter/FloatingFilter'
import { SetFilter } from '@/components/transactions/SetFloatingFilter/SetFilter'
import { SetFloatingFilter } from '@/components/transactions/SetFloatingFilter/SetFloatingFilter'
import { AddTransactionModal } from '@/components/transactions/AddTransactionModal/AddTransactionModal'
import { useTransactions } from '@/api/transactions'
import { useContainerWidth } from '@/hooks/useContainerWidth'
import type { Transaction } from '@/types/transaction'
import './TransactionsPage.scss'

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
  const { ref: containerRef, width: containerWidth } = useContainerWidth()
  const [modalOpen, setModalOpen] = useState(false)

  const lastSynced = useMemo(() => {
    if (!transactions?.length) return '—'
    const latest = transactions.reduce((a, b) => (a.date > b.date ? a : b))
    return format(parseISO(latest.date), 'dd MMM yyyy')
  }, [transactions])

  const columnDefs = useMemo<ColDef<Transaction>[]>(
    () => [
      {
        field: 'date',
        headerName: 'Date',
        filter: 'agDateColumnFilter',
        sort: 'desc',
        width: 160,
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
        floatingFilterComponent: SetFloatingFilter,
        valueFormatter: ({ value }) => (value as string | null) ?? '—',
        flex: 1,
        minWidth: 110,
      },
      {
        field: 'subcategoryName',
        headerName: 'Subcategory',
        filter: SetFilter,
        floatingFilterComponent: SetFloatingFilter,
        valueFormatter: ({ value }) => (value as string | null) ?? '—',
        hide: containerWidth < 700,
        flex: 1,
        minWidth: 120,
      },
      {
        field: 'brandName',
        headerName: 'Brand',
        filter: SetFilter,
        floatingFilterComponent: SetFloatingFilter,
        valueFormatter: ({ value }) => (value as string | null) ?? '—',
        hide: containerWidth < 800,
        flex: 1,
        minWidth: 110,
      },
      {
        field: 'locationName',
        headerName: 'Location',
        filter: SetFilter,
        floatingFilterComponent: SetFloatingFilter,
        valueFormatter: ({ value }) => (value as string | null) ?? '—',
        hide: containerWidth < 900,
        flex: 1,
        minWidth: 110,
      },
      {
        field: 'description',
        headerName: 'Description',
        filter: 'agTextColumnFilter',
        valueFormatter: ({ value }) => (value as string | null) ?? '—',
        hide: containerWidth < 900,
        flex: 1,
        minWidth: 120,
      },
      {
        field: 'cardName',
        headerName: 'Card',
        filter: SetFilter,
        floatingFilterComponent: SetFloatingFilter,
        hide: containerWidth < 1100,
        flex: 1,
        minWidth: 120,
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
        type: 'numericColumn',
        cellStyle: { textAlign: 'left' },
        headerClass: 'ag-left-aligned-header',
        width: 150,
        cellRenderer: ({ data }: { data: Transaction | undefined }) => {
          if (!data) return null
          const formatted = new Intl.NumberFormat('en-GB', {
            style: 'currency',
            currency: data.currency,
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
    ],
    [containerWidth],
  )

  return (
    <div ref={containerRef} className="transactions-page">
      <div className="transactions-page__header">
        <div className="transactions-page__header-top">
          <h1 className="transactions-page__title">Transactions</h1>
          <div className="transactions-page__actions">
            <Button size="sm" onClick={() => setModalOpen(true)}>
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
      </div>

      <Tabs defaultValue="overview">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="calendar">Calendar</TabsTrigger>
          <TabsTrigger value="timeline">Timeline</TabsTrigger>
          <TabsTrigger value="recurring">Recurring</TabsTrigger>
        </TabsList>

        <Separator className="transactions-page__divider" />

        <TabsPanel value="overview">
          <Card className="transactions-page__grid">
            <AgGridReact
              rowData={transactions ?? []}
              columnDefs={columnDefs}
              theme={agTheme}
              domLayout="autoHeight"
              loading={isLoading}
              defaultColDef={{
                sortable: true,
                resizable: true,
                filter: true,
                floatingFilter: true,
                floatingFilterComponent: FloatingFilter,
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

      <AddTransactionModal open={modalOpen} onOpenChange={setModalOpen} />
    </div>
  )
}
