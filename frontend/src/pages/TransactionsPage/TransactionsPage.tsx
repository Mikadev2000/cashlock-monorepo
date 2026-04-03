import { useMemo } from 'react'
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
import { FloatingFilter } from '@/components/transactions/FloatingFilter/FloatingFilter'
import { SetFilter } from '@/components/transactions/SetFloatingFilter/SetFilter'
import { SetFloatingFilter } from '@/components/transactions/SetFloatingFilter/SetFloatingFilter'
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
      <h1 className="transactions-page__title">Transactions</h1>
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
    </div>
  )
}
