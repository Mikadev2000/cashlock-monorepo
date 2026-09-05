import { useCallback, useMemo, useState } from 'react'
import { Plus, Pencil, Trash2, CreditCard } from 'lucide-react'
import { AgGridReact } from 'ag-grid-react'
import {
  AllCommunityModule,
  ModuleRegistry,
  themeQuartz,
  type ColDef,
} from 'ag-grid-community'
import { Button } from '@/components/ui/Button/Button'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card/Card'
import { CardModal } from '@/components/cards/CardModal/CardModal'
import { useCards, useArchiveCard, type CardDto } from '@/api/reference'
import { useCurrency } from '@/context/CurrencyContext'
import './CardsPage.scss'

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

export function CardsPage() {
  const { data: cards = [], isLoading } = useCards()
  const { mutate: archiveCard } = useArchiveCard()
  const { currency } = useCurrency()

  const [addOpen, setAddOpen] = useState(false)
  const [editCard, setEditCard] = useState<CardDto | null>(null)

  const handleEdit = useCallback((card: CardDto) => {
    setEditCard(card)
  }, [])

  const handleArchive = useCallback((id: string) => {
    archiveCard(id)
  }, [archiveCard])

  const colDefs = useMemo<ColDef<CardDto>[]>(() => [
    {
      headerName: 'Card',
      flex: 1,
      minWidth: 200,
      valueGetter: ({ data }) => data?.name ?? '',
      cellRenderer: ({ data }: { data: CardDto | undefined }) => {
        if (!data) return null
        return (
          <div className="cards-page__name-cell">
            <div
              className="cards-page__card-swatch"
              style={{ background: data.color ?? '#9e9e9e' }}
            />
            <span>{data.name}</span>
          </div>
        )
      },
    },
    {
      field: 'type',
      headerName: 'Type',
      width: 120,
      valueFormatter: ({ value }: { value: string | null }) => value ?? '—',
    },
    {
      field: 'accountName',
      headerName: 'Account',
      width: 140,
      valueFormatter: ({ value }: { value: string | null }) => value ?? '—',
    },
    {
      field: 'lastFour',
      headerName: 'Number',
      width: 150,
      valueFormatter: ({ value }: { value: string | null }) =>
        value ? `•••• ${value}` : '—',
    },
    {
      field: 'value',
      headerName: 'Balance',
      width: 130,
      valueFormatter: ({ value }: { value: number }) =>
        value != null
          ? new Intl.NumberFormat('en', { style: 'currency', currency }).format(value)
          : '—',
    },
    {
      field: 'isDefault',
      headerName: 'Default',
      width: 100,
      cellRenderer: ({ value }: { value: boolean }) =>
        value ? <span className="cards-page__default-badge">Default</span> : null,
    },
    {
      headerName: 'Actions',
      width: 100,
      sortable: false,
      filter: false,
      resizable: false,
      cellRenderer: ({ data }: { data: CardDto | undefined }) => {
        if (!data) return null
        return (
          <div className="cards-page__actions-cell">
            <button
              className="cards-page__action-btn"
              onClick={() => handleEdit(data)}
              aria-label="Edit"
            >
              <Pencil size={13} />
            </button>
            <button
              className="cards-page__action-btn cards-page__action-btn--destructive"
              onClick={() => handleArchive(data.id)}
              aria-label="Archive"
            >
              <Trash2 size={13} />
            </button>
          </div>
        )
      },
    },
  ], [handleEdit, handleArchive, currency])

  const defaultColDef = useMemo(() => ({
    sortable: true,
    resizable: true,
    filter: false,
    suppressHeaderFilterButton: true,
  }), [])

  return (
    <div className="cards-page">
      <div className="cards-page__background" aria-hidden="true" />

      <div className="cards-page__header">
        <div className="cards-page__header-top">
          <h1 className="cards-page__title">Cards</h1>
          <div className="cards-page__actions">
            <Button size="sm" onClick={() => setAddOpen(true)}>
              <Plus size={14} />
              Add Card
            </Button>
          </div>
        </div>
      </div>

      <div className="cards-page__content">
        <Card className="cards-page__grid">
          <CardHeader>
            <CardTitle>Cards</CardTitle>
          </CardHeader>
          <CardContent>
            {!isLoading && cards.length === 0 ? (
              <div className="cards-page__empty">
                <CreditCard size={40} className="cards-page__empty-icon" />
                <h3 className="cards-page__empty-title">No cards yet</h3>
                <p className="cards-page__empty-text">Add your first card to get started.</p>
                <Button size="sm" onClick={() => setAddOpen(true)}>
                  <Plus size={14} />
                  Add Card
                </Button>
              </div>
            ) : (
              <AgGridReact<CardDto>
                rowData={cards}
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

      <CardModal open={addOpen} onOpenChange={setAddOpen} />

      <CardModal
        key={editCard?.id ?? 'edit-card'}
        open={editCard !== null}
        onOpenChange={(open) => { if (!open) setEditCard(null) }}
        initialData={editCard ?? undefined}
      />
    </div>
  )
}
