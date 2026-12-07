import type { ColDef } from 'ag-grid-community'
import { format, parseISO } from 'date-fns'
import type { Transaction } from '@/types/transaction'

type Sortable = Pick<Transaction, 'date' | 'createdAt'>

/** Ascending: by transaction date, then by when the entry was logged. */
export function compareByDateThenCreated(a: Sortable, b: Sortable): number {
  if (a.date !== b.date) return a.date < b.date ? -1 : 1
  // Parsed, not string-compared: the number of fractional-second digits varies
  return Date.parse(a.createdAt) - Date.parse(b.createdAt)
}

export const loggedAtTooltip = (createdAt: string | undefined) =>
  createdAt ? `Logged ${format(parseISO(createdAt), 'dd MMM yyyy, HH:mm')}` : null

export const transactionDateColumn: Pick<ColDef<Transaction>, 'comparator' | 'tooltipValueGetter'> = {
  comparator: (_a, _b, nodeA, nodeB) =>
    nodeA.data && nodeB.data ? compareByDateThenCreated(nodeA.data, nodeB.data) : 0,
  tooltipValueGetter: ({ data }) => loggedAtTooltip(data?.createdAt),
}
