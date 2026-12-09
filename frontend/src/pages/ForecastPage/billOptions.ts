import type { BrandDto, CategoryDto } from '@/api/reference'
import type { Bill } from '@/api/forecast'

export type BillLinkKind = 'category' | 'subcategory' | 'brand'

/** One pickable thing a bill can be linked to. */
export interface BillOption {
  key: string
  kind: BillLinkKind
  id: string
  /** Shown in the list; subcategories are prefixed with their category ("Home › Rent"). */
  label: string
  /** What the bill is called once picked ("Rent"). */
  name: string
  /** Emoji for categories and subcategories; brands have none. */
  icon: string | null
  /** Brand colour, used for the initial avatar. */
  color: string | null
}

export interface BillOptionGroup {
  value: string
  items: BillOption[]
}

export type BillLink = Pick<Bill, 'categoryId' | 'subcategoryId' | 'brandId'>

export const NO_LINK: BillLink = { categoryId: null, subcategoryId: null, brandId: null }

export function buildBillOptions(categories: CategoryDto[], brands: BrandDto[]): BillOptionGroup[] {
  const byName = (a: BillOption, b: BillOption) => a.label.localeCompare(b.label)

  const categoryItems: BillOption[] = categories
    .map(c => ({ key: `category:${c.id}`, kind: 'category' as const, id: c.id, label: c.name, name: c.name, icon: c.icon, color: c.color }))
    .sort(byName)

  const subcategoryItems: BillOption[] = categories
    .flatMap(c =>
      c.subcategories.map(s => ({
        key: `subcategory:${s.id}`,
        kind: 'subcategory' as const,
        id: s.id,
        label: `${c.name} › ${s.name}`,
        name: s.name,
        icon: s.icon ?? c.icon,
        color: c.color,
      })),
    )
    .sort(byName)

  const brandItems: BillOption[] = brands
    .filter(b => !b.isArchived)
    .map(b => ({ key: `brand:${b.id}`, kind: 'brand' as const, id: b.id, label: b.name, name: b.name, icon: null, color: b.color }))
    .sort(byName)

  return [
    { value: 'Brands', items: brandItems },
    { value: 'Subcategories', items: subcategoryItems },
    { value: 'Categories', items: categoryItems },
  ].filter(g => g.items.length > 0)
}

/** Case-insensitive substring match on the label; groups left empty are dropped. */
export function filterBillOptions(groups: BillOptionGroup[], query: string): BillOptionGroup[] {
  const q = query.trim().toLowerCase()
  if (!q) return groups
  return groups
    .map(g => ({ ...g, items: g.items.filter(o => o.label.toLowerCase().includes(q)) }))
    .filter(g => g.items.length > 0)
}

export function linkFromOption(option: BillOption): BillLink {
  return {
    categoryId: option.kind === 'category' ? option.id : null,
    subcategoryId: option.kind === 'subcategory' ? option.id : null,
    brandId: option.kind === 'brand' ? option.id : null,
  }
}

export function optionForBill(bill: BillLink, groups: BillOptionGroup[]): BillOption | null {
  // The most specific link wins.
  let key: string | null = null
  if (bill.subcategoryId) key = `subcategory:${bill.subcategoryId}`
  else if (bill.brandId) key = `brand:${bill.brandId}`
  else if (bill.categoryId) key = `category:${bill.categoryId}`
  if (!key) return null
  for (const g of groups) {
    const found = g.items.find(o => o.key === key)
    if (found) return found
  }
  return null
}

export function isLinked(bill: BillLink): boolean {
  return Boolean(bill.categoryId || bill.subcategoryId || bill.brandId)
}
