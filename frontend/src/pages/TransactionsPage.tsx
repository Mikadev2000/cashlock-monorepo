import { useMemo } from 'react'
import { type ColumnDef, getCoreRowModel, useReactTable, type VisibilityState } from '@tanstack/react-table'
import { format } from 'date-fns'
import { cn } from '@/lib/utils'
import { Card } from '@/components/ui/card'
import { DataTable } from '@/components/transactions/DataTable'
import { useTransactions } from '@/api/transactions'
import { useContainerWidth } from '@/hooks/useContainerWidth'
import type { Transaction } from '@/types/transaction'

const columns: ColumnDef<Transaction>[] = [
  {
    accessorKey: 'date',
    header: 'Date',
    cell: ({ getValue }) => format(new Date(getValue<string>()), 'dd MMM yyyy'),
  },
  {
    accessorKey: 'categoryName',
    header: 'Category',
    cell: ({ getValue }) => {
      const v = getValue<string | null>()
      return v ?? <span className="text-muted-foreground">—</span>
    },
  },
  {
    accessorKey: 'subcategoryName',
    header: 'Subcategory',
    cell: ({ getValue }) => {
      const v = getValue<string | null>()
      return v ?? <span className="text-muted-foreground">—</span>
    },
  },
  {
    accessorKey: 'locationName',
    header: 'Location',
    cell: ({ getValue }) => {
      const v = getValue<string | null>()
      return v ?? <span className="text-muted-foreground">—</span>
    },
  },
  {
    accessorKey: 'description',
    header: 'Description',
    cell: ({ getValue }) => {
      const v = getValue<string | null>()
      return v ?? <span className="text-muted-foreground">—</span>
    },
  },
  {
    accessorKey: 'amount',
    header: () => <span className="block text-right">Amount</span>,
    cell: ({ row }) => {
      const { amount, currency, type } = row.original
      const sign = type === 'CREDIT' ? '+' : type === 'DEBIT' ? '-' : ''
      const formatted = new Intl.NumberFormat('en-GB', {
        style: 'currency',
        currency,
      }).format(amount)
      return (
        <span
          className={cn(
            'block text-right font-mono tabular-nums',
            type === 'CREDIT' && 'text-green-600',
            type === 'DEBIT' && 'text-red-500',
          )}
        >
          {sign}{formatted}
        </span>
      )
    },
  },
]

export function TransactionsPage() {
  const { data: transactions, isLoading } = useTransactions()
  const { ref: containerRef, width: containerWidth } = useContainerWidth()

  const columnVisibility = useMemo<VisibilityState>(
    () => ({
      subcategoryName: containerWidth >= 700,
      locationName: containerWidth >= 900,
      description: containerWidth >= 900,
    }),
    [containerWidth],
  )

  const table = useReactTable({
    data: transactions ?? [],
    columns,
    state: { columnVisibility },
    getCoreRowModel: getCoreRowModel(),
  })

  return (
    <div ref={containerRef} className="max-w-5xl mx-auto w-full">
      <h1 className="text-2xl font-semibold mb-6">Transactions</h1>

      {isLoading ? (
        <Card className="p-8 text-center text-muted-foreground text-sm">
          Loading transactions…
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <DataTable table={table} />
        </Card>
      )}
    </div>
  )
}
