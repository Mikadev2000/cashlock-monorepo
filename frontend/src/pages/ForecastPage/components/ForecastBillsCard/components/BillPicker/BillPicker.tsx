import { useMemo, type CSSProperties } from 'react'
import { Receipt } from 'lucide-react'
import { useBrands, useCategories } from '@/api/reference'
import type { Bill } from '@/api/forecast'
import {
  Combobox,
  ComboboxCollection,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxGroup,
  ComboboxGroupLabel,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from '@/components/ui/Combobox/Combobox'
import {
  NO_LINK,
  buildBillOptions,
  filterBillOptions,
  isLinked,
  linkFromOption,
  optionForBill,
  type BillOption,
  type BillOptionGroup,
} from '@/pages/ForecastPage/components/ForecastBillsCard/billOptions'
import './BillPicker.scss'

/** Emoji for categories, a coloured initial for brands, a receipt for custom bills. */
export function BillIcon({ option }: Readonly<{ option: BillOption | null }>) {
  if (!option) {
    return (
      <span className="bill-icon bill-icon--custom" aria-hidden="true">
        <Receipt size={14} />
      </span>
    )
  }
  if (option.icon) {
    return (
      <span className="bill-icon" aria-hidden="true">
        {option.icon}
      </span>
    )
  }
  return (
    <span
      className="bill-icon bill-icon--initial"
      style={option.color ? { backgroundColor: option.color } : undefined}
      aria-hidden="true"
    >
      {option.label.charAt(0).toUpperCase()}
    </span>
  )
}

interface BillPickerProps {
  bill: Bill
  onChange: (patch: Partial<Bill>) => void
}

/**
 * One searchable field for a bill's name. Picking a category, subcategory or brand fills the
 * name and links the bill to it; typing anything else makes it a custom bill with no link.
 */
export function BillPicker({ bill, onChange }: Readonly<BillPickerProps>) {
  const { data: categories = [] } = useCategories()
  const { data: brands = [] } = useBrands()
  const groups = useMemo(() => buildBillOptions(categories, brands), [categories, brands])
  const selected = isLinked(bill) ? optionForBill(bill, groups) : null

  // Once an item is picked the input shows its label; reopening should list everything, not just that item.
  const query = bill.name === selected?.name ? '' : bill.name
  const filtered = useMemo<BillOptionGroup[]>(() => filterBillOptions(groups, query), [groups, query])

  return (
    <div className="bill-picker" style={{ '--combobox-adornment-width': '28px' } as CSSProperties}>
      <span className="bill-picker__adornment">
        <BillIcon option={selected} />
      </span>
      <Combobox<BillOption>
        items={filtered}
        filter={null}
        value={selected}
        inputValue={bill.name}
        itemToStringLabel={o => o.label}
        isItemEqualToValue={(a, b) => a.key === b.key}
        onValueChange={option => {
          if (option) onChange({ name: option.name, ...linkFromOption(option) })
        }}
        onInputValueChange={(text, details) => {
          // Only typing changes the name; selecting an item is handled by onValueChange.
          if (details.reason === 'input-change') onChange({ name: text, ...NO_LINK })
        }}
      >
        <ComboboxInput placeholder="Search or type a bill, e.g. Rent" aria-label="Bill name" />
        <ComboboxContent>
          <ComboboxEmpty>No matches. Keep typing to use it as a custom name.</ComboboxEmpty>
          <ComboboxList>
            {(group: BillOptionGroup) => (
              <ComboboxGroup key={group.value} items={group.items}>
                <ComboboxGroupLabel>{group.value}</ComboboxGroupLabel>
                <ComboboxCollection>
                  {(option: BillOption) => (
                    <ComboboxItem key={option.key} value={option}>
                      <BillIcon option={option} />
                      <span>{option.label}</span>
                    </ComboboxItem>
                  )}
                </ComboboxCollection>
              </ComboboxGroup>
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
    </div>
  )
}
