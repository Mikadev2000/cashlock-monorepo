import { useCallback, useMemo } from 'react'
import { useParams, useNavigate } from 'react-router'
import { ArrowLeft, Tag } from 'lucide-react'
import { AgGridReact } from 'ag-grid-react'
import {
  AllCommunityModule,
  ModuleRegistry,
  themeQuartz,
  type ColDef,
} from 'ag-grid-community'
import { addDays, format, parseISO, subDays, getMonth, getYear } from 'date-fns'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/Button/Button'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card/Card'
import { CategoryTrendChart } from '@/components/charts/CategoryTrendChart/CategoryTrendChart'
import { useCategories, withIcon } from '@/api/reference'
import { useTransactions } from '@/api/transactions'
import { useCurrency } from '@/context/CurrencyContext'
import type { Transaction } from '@/types/transaction'
import './CategoryDetailPage.scss'

ModuleRegistry.registerModules([AllCommunityModule])

const WINDOW_DAYS = 90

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

export function CategoryDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { data: categories = [], isLoading } = useCategories()
  const { currency } = useCurrency()

  const category = useMemo(() => categories.find(c => c.id === id) ?? null, [categories, id])

  const today = useMemo(() => new Date(), [])
  const fromKey = useMemo(() => format(subDays(today, WINDOW_DAYS), 'yyyy-MM-dd'), [today])
  const toKey = useMemo(() => format(addDays(today, 30), 'yyyy-MM-dd'), [today])
  const { data: allTransactions, isLoading: txLoading } = useTransactions({ from: fromKey, to: toKey })

  const categoryTransactions = useMemo(
    () => (category ? (allTransactions ?? []).filter(tx => tx.categoryName === category.name) : []),
    [allTransactions, category],
  )

  const spentThisMonth = useMemo(() => {
    const month = getMonth(today)
    const year = getYear(today)
    return categoryTransactions.reduce((sum, tx) => {
      if (tx.type !== 'EXPENSE') return sum
      const d = parseISO(tx.date)
      if (getMonth(d) !== month || getYear(d) !== year) return sum
      return sum + tx.amount
    }, 0)
  }, [categoryTransactions, today])

  const fmt = useCallback(
    (amount: number) =>
      new Intl.NumberFormat('en', { style: 'currency', currency }).format(amount),
    [currency],
  )

  const handleBack = useCallback(() => navigate('/categories'), [navigate])

  const colDefs = useMemo<ColDef<Transaction>[]>(() => [
    {
      field: 'date',
      headerName: 'Date',
      width: 120,
      sort: 'desc',
      valueFormatter: ({ value }) => (value ? format(parseISO(value as string), 'dd MMM yyyy') : '—'),
    },
    {
      field: 'subcategoryName',
      headerName: 'Subcategory',
      width: 130,
      valueFormatter: ({ value }) => (value as string | null) ?? '—',
    },
    {
      field: 'brandName',
      headerName: 'Brand',
      width: 120,
      valueFormatter: ({ value }) => (value as string | null) ?? '—',
    },
    {
      field: 'locationName',
      headerName: 'Location',
      width: 120,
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
      width: 120,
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
      width: 110,
      cellRenderer: ({ data }: { data: Transaction | undefined }) => {
        if (!data) return null
        const formatted = new Intl.NumberFormat('en', { style: 'currency', currency }).format(data.amount)
        const sign = data.type === 'INCOME' ? '+' : data.type === 'EXPENSE' ? '−' : ''
        return (
          <span className={cn(
            'category-detail-page__amount',
            data.type === 'INCOME' && 'category-detail-page__amount--credit',
            data.type === 'EXPENSE' && 'category-detail-page__amount--debit',
          )}>
            {sign}{formatted}
          </span>
        )
      },
    },
  ], [currency])

  const defaultColDef = useMemo(() => ({
    sortable: true,
    resizable: true,
    filter: false,
  }), [])

  if (!isLoading && !category) {
    return (
      <div className="category-detail-page">
        <div className="category-detail-page__background" />
        <div className="category-detail-page__content">
          <div className="category-detail-page__empty">
            <Tag size={40} className="category-detail-page__empty-icon" />
            <h3 className="category-detail-page__empty-title">Category not found</h3>
            <p className="category-detail-page__empty-text">
              This category may have been removed.
            </p>
            <Button variant="outline" size="sm" onClick={handleBack}>
              <ArrowLeft size={14} />
              Back to Categories
            </Button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="category-detail-page">
      <div className="category-detail-page__background" />

      <div className="category-detail-page__header">
        <Button
          variant="ghost"
          size="sm"
          className="category-detail-page__back"
          onClick={handleBack}
        >
          <ArrowLeft size={14} />
          Back to Categories
        </Button>

        {category && (
          <div className="category-detail-page__header-row">
            <div className="category-detail-page__title-group">
              <h1 className="category-detail-page__title">{withIcon(category.icon, category.name)}</h1>
              {category.subcategories.length > 0 && (
                <div className="category-detail-page__meta">
                  <span className="category-detail-page__type-badge">
                    {category.subcategories.length} subcategor{category.subcategories.length === 1 ? 'y' : 'ies'}
                  </span>
                </div>
              )}
            </div>
            <div className="category-detail-page__stat-group">
              <span className="category-detail-page__stat-label">Spent this month</span>
              <span className="category-detail-page__stat-value">{fmt(spentThisMonth)}</span>
            </div>
          </div>
        )}
      </div>

      <div className="category-detail-page__content">
        {category && (
          <div className="category-detail-page__grid">
            <CategoryTrendChart categoryName={category.name} />

            <Card className="category-detail-page__table">
              <CardHeader>
                <CardTitle>Transactions</CardTitle>
              </CardHeader>
              <CardContent>
                <AgGridReact<Transaction>
                  rowData={categoryTransactions}
                  columnDefs={colDefs}
                  defaultColDef={defaultColDef}
                  theme={agTheme}
                  domLayout="autoHeight"
                  loading={txLoading}
                />
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  )
}
