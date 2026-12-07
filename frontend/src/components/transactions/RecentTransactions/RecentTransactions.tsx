import { useMemo } from 'react'
import { useNavigate } from 'react-router'
import { AgGridReact } from 'ag-grid-react'
import { AllCommunityModule, ModuleRegistry, themeQuartz, type ColDef } from 'ag-grid-community'
import { format, parseISO } from 'date-fns'
import { Plus } from 'lucide-react'
import { cn } from '@/lib/utils'
import { compareByDateThenCreated, loggedAtTooltip } from '@/lib/transactionDateColumn'
import { Card, CardHeader, CardTitle, CardAction, CardContent } from '@/components/ui/Card/Card'
import { Button } from '@/components/ui/Button/Button'
import { useCurrency } from '@/context/CurrencyContext'
import { useCategories, useCategoryIconMap, withIcon } from '@/api/reference'
import type { Transaction } from '@/types/transaction'
import './RecentTransactions.scss'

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

interface RecentTransactionsProps {
  transactions: Transaction[]
  onAddTransaction?: () => void
}

export function RecentTransactions({ transactions, onAddTransaction }: RecentTransactionsProps) {
  const navigate = useNavigate()
  const { currency } = useCurrency()
  const { catIconMap, subIconMap } = useCategoryIconMap()
  const { data: categories = [] } = useCategories()
  const categoryNameToId = useMemo(() => new Map(categories.map(c => [c.name, c.id])), [categories])

  const recentRows = useMemo(
    () =>
      [...transactions]
        .sort((a, b) => compareByDateThenCreated(b, a))
        .slice(0, 10),
    [transactions],
  )

  const columnDefs = useMemo<ColDef<Transaction>[]>(
    () => [
      {
        field: 'date',
        headerName: 'Date',
        width: 120,
        tooltipValueGetter: ({ data }) => loggedAtTooltip(data?.createdAt),
        valueFormatter: ({ value }) =>
          value ? format(parseISO(value as string), 'dd MMM yyyy') : '—',
      },
      {
        field: 'categoryName',
        headerName: 'Category',
        width: 130,
        valueFormatter: ({ value }) => {
          const name = value as string | null
          return name ? withIcon(catIconMap.get(name), name) : '—'
        },
        cellRenderer: ({ value }: { value: string | null }) => {
          if (!value) return '—'
          const icon = catIconMap.get(value)
          const categoryId = categoryNameToId.get(value)
          return (
            <div className="recent-transactions__category-cell">
              {icon && <span>{icon}</span>}
              <button
                type="button"
                className="recent-transactions__category-name"
                onClick={(e) => {
                  e.stopPropagation()
                  if (categoryId) navigate(`/categories/${categoryId}`)
                }}
              >
                {value}
              </button>
            </div>
          )
        },
      },
      {
        field: 'subcategoryName',
        headerName: 'Subcategory',
        width: 130,
        valueFormatter: ({ value }) => {
          const name = value as string | null
          return name ? withIcon(subIconMap.get(name), name) : '—'
        },
      },
      {
        field: 'brandName',
        headerName: 'Brand',
        width: 110,
        valueFormatter: ({ value }) => (value as string | null) ?? '—',
      },
      {
        field: 'locationName',
        headerName: 'Location',
        width: 110,
        valueFormatter: ({ value }) => (value as string | null) ?? '—',
      },
      {
        field: 'description',
        headerName: 'Description',
        flex: 1,
        minWidth: 140,
        valueFormatter: ({ value }) => (value as string | null) ?? '—',
      },
      {
        field: 'cardName',
        headerName: 'Card',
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
            <span
              className={cn(
                'recent-transactions__amount',
                data.type === 'INCOME' && 'recent-transactions__amount--credit',
                data.type === 'EXPENSE' && 'recent-transactions__amount--debit',
              )}
            >
              {sign}{formatted}
            </span>
          )
        },
      },
    ],
    [currency, catIconMap, subIconMap, categoryNameToId, navigate],
  )

  return (
    <Card className="recent-transactions">
      <CardHeader>
        <CardTitle>Recent Transactions</CardTitle>
        {onAddTransaction && (
          <CardAction>
            <Button size="sm" variant="outline" className="recent-transactions__add-btn" onClick={onAddTransaction}>
              <Plus size={14} />
              Add Transaction
            </Button>
          </CardAction>
        )}
      </CardHeader>
      <CardContent className="recent-transactions__content">
        <AgGridReact
          tooltipShowDelay={300}
          rowData={recentRows}
          columnDefs={columnDefs}
          theme={agTheme}
          domLayout="autoHeight"
          defaultColDef={{
            sortable: false,
            resizable: true,
            filter: false,
            suppressFloatingFilterButton: true,
            suppressHeaderFilterButton: true,
          }}
        />
      </CardContent>
    </Card>
  )
}
