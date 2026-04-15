import { useState, useEffect } from 'react'
import { ChevronDown, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/Button/Button'
import { Input } from '@/components/ui/Input/Input'
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogPopup,
  DialogPortal,
  DialogTitle,
} from '@/components/ui/Dialog/Dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/DropdownMenu/DropdownMenu'
import { useAddTransaction, useUpdateTransaction } from '@/api/transactions'
import { useCategories, useCards, useBrands } from '@/api/reference'
import { useCurrency } from '@/context/CurrencyContext'
import { useServerStatus } from '@/context/ServerStatusContext'
import type { CategoryDto, CardDto, BrandDto } from '@/api/reference'
import type { Transaction, TransactionType } from '@/types/transaction'
import './TransactionModal.scss'

const FALLBACK_CATEGORIES: CategoryDto[] = [
  { id: 'f-1', name: 'Food & Drink', icon: null, color: null, subcategories: [
    { id: 'f-1a', name: 'Restaurants', icon: null },
    { id: 'f-1b', name: 'Groceries', icon: null },
    { id: 'f-1c', name: 'Coffee', icon: null },
  ]},
  { id: 'f-2', name: 'Shopping', icon: null, color: null, subcategories: [
    { id: 'f-2a', name: 'Clothing', icon: null },
    { id: 'f-2b', name: 'Electronics', icon: null },
  ]},
  { id: 'f-3', name: 'Transport', icon: null, color: null, subcategories: [
    { id: 'f-3a', name: 'Fuel', icon: null },
    { id: 'f-3b', name: 'Public Transport', icon: null },
  ]},
  { id: 'f-4', name: 'Entertainment', icon: null, color: null, subcategories: [
    { id: 'f-4a', name: 'Subscriptions', icon: null },
  ]},
  { id: 'f-5', name: 'Bills', icon: null, color: null, subcategories: [
    { id: 'f-5a', name: 'Utilities', icon: null },
  ]},
  { id: 'f-6', name: 'Health', icon: null, color: null, subcategories: [
    { id: 'f-6a', name: 'Gym', icon: null },
  ]},
  { id: 'f-7', name: 'Income', icon: null, color: null, subcategories: [] },
]

const FALLBACK_CARDS: CardDto[] = [
  { id: 'fc-1', name: 'Monzo', type: 'DEBIT', lastFour: '1234', color: null, isDefault: true, value: 0, isArchived: false },
  { id: 'fc-2', name: 'Amex', type: 'CREDIT', lastFour: '5678', color: null, isDefault: false, value: 0, isArchived: false },
  { id: 'fc-3', name: 'Savings', type: 'SAVINGS', lastFour: null, color: null, isDefault: false, value: 0, isArchived: false },
]

const FALLBACK_BRANDS: BrandDto[] = [
  { id: 'fb-1', name: 'Amazon', categoryId: null, logo: null, color: null, isDefault: true, isArchived: false },
  { id: 'fb-2', name: 'Tesco', categoryId: null, logo: null, color: null, isDefault: false, isArchived: false },
  { id: 'fb-3', name: 'Netflix', categoryId: null, logo: null, color: null, isDefault: false, isArchived: false },
  { id: 'fb-4', name: 'ASOS', categoryId: null, logo: null, color: null, isDefault: false, isArchived: false },
  { id: 'fb-5', name: 'BP', categoryId: null, logo: null, color: null, isDefault: false, isArchived: false },
  { id: 'fb-6', name: 'Costa', categoryId: null, logo: null, color: null, isDefault: false, isArchived: false },
  { id: 'fb-7', name: 'PureGym', categoryId: null, logo: null, color: null, isDefault: false, isArchived: false },
  { id: 'fb-8', name: 'British Gas', categoryId: null, logo: null, color: null, isDefault: false, isArchived: false },
  { id: 'fb-9', name: 'Dishoom', categoryId: null, logo: null, color: null, isDefault: false, isArchived: false },
]

interface TransactionModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialData?: Transaction
  onSave?: (tx: Transaction) => void
}

function SelectField({
  value,
  placeholder,
  options,
  onChange,
}: {
  value: string | null
  placeholder: string
  options: string[]
  onChange: (value: string | null) => void
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={cn(
          'add-transaction-modal__select-trigger',
          !value && 'add-transaction-modal__select-trigger--placeholder',
        )}
      >
        <span>{value ?? placeholder}</span>
        <ChevronDown size={16} />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="add-transaction-modal__dropdown-content">
        {value !== null && (
          <DropdownMenuItem onClick={() => onChange(null)}>None</DropdownMenuItem>
        )}
        {options.map((opt) => (
          <DropdownMenuItem key={opt} onClick={() => onChange(opt)}>
            {opt}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

const TYPE_LABELS: Record<TransactionType, string> = {
  EXPENSE: 'Expense',
  INCOME: 'Income',
  TRANSFER: 'Transfer',
}

const TYPES: TransactionType[] = ['EXPENSE', 'INCOME', 'TRANSFER']

export function TransactionModal({ open, onOpenChange, initialData, onSave }: TransactionModalProps) {
  const isEditing = initialData !== undefined
  const { currency, currencySymbol } = useCurrency()
  const { mutate: mutateCreate, isPending: isCreating } = useAddTransaction()
  const { mutate: mutateUpdate, isPending: isUpdating } = useUpdateTransaction()
  const { serverStatus, enqueue } = useServerStatus()
  const { data: categoriesData = [] } = useCategories()
  const { data: cardsData = [] } = useCards()
  const { data: brandsData = [] } = useBrands()
  const categories = categoriesData.length > 0 ? categoriesData : FALLBACK_CATEGORIES
  const cards = cardsData.length > 0 ? cardsData : FALLBACK_CARDS
  const brands = brandsData.length > 0 ? brandsData : FALLBACK_BRANDS
  const isPending = isCreating || isUpdating

  useEffect(() => {
    if (open && !isEditing) {
      const defaultCard = cardsData.find((c) => c.isDefault)
      if (defaultCard) setCardName(defaultCard.name)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  const [type, setType] = useState<TransactionType>('EXPENSE')
  const [amount, setAmount] = useState('')
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [categoryName, setCategoryName] = useState<string | null>(null)
  const [subcategoryName, setSubcategoryName] = useState<string | null>(null)
  const [brandName, setBrandName] = useState<string | null>(null)
  const [cardName, setCardName] = useState<string | null>(null)
  const [toCardName, setToCardName] = useState<string | null>(null)
  const [description, setDescription] = useState('')

  const isTransfer = type === 'TRANSFER'
  const cardLabel = type === 'EXPENSE' ? 'Payment Method' : type === 'INCOME' ? 'Income To' : 'From Card'
  const availableSubcategories =
    categories.find((c) => c.name === categoryName)?.subcategories.map((s) => s.name) ?? []

  function resetForm() {
    setType('EXPENSE')
    setAmount('')
    setDate(new Date().toISOString().slice(0, 10))
    setCategoryName(null)
    setSubcategoryName(null)
    setBrandName(null)
    setCardName(null)
    setToCardName(null)
    setDescription('')
  }

  function handleOpenChange(nextOpen: boolean) {
    if (nextOpen && initialData) {
      setType(initialData.type ?? 'EXPENSE')
      setAmount(String(initialData.amount))
      setDate(initialData.date)
      setCategoryName(initialData.categoryName)
      setSubcategoryName(initialData.subcategoryName)
      setBrandName(initialData.brandName)
      setCardName(initialData.cardName)
      setToCardName(initialData.toCardName)
      setDescription(initialData.description ?? '')
    } else if (!nextOpen) {
      resetForm()
    }
    onOpenChange(nextOpen)
  }

  function handleTypeChange(newType: TransactionType) {
    if (newType === 'TRANSFER') {
      setCategoryName(null)
      setSubcategoryName(null)
      setBrandName(null)
    } else if (type === 'TRANSFER') {
      setToCardName(null)
    }
    setType(newType)
  }

  function handleCategoryChange(name: string | null) {
    setCategoryName(name)
    setSubcategoryName(null)
  }

  function handleSubmit() {
    const parsedAmount = parseFloat(amount)
    if (isNaN(parsedAmount) || parsedAmount <= 0) return

    if (onSave) {
      onSave({
        id: isEditing ? initialData.id : crypto.randomUUID(),
        amount: parsedAmount,
        date,
        type,
        categoryName,
        subcategoryName,
        brandName,
        locationName: null,
        cardName,
        toCardName: isTransfer ? toCardName : null,
        description: description.trim() || null,
        currency,
      })
      resetForm()
      onOpenChange(false)
      return
    }

    if (!cardName) return
    if (isTransfer && !toCardName) return

    const payload = {
      amount: parsedAmount,
      date,
      type,
      categoryName,
      subcategoryName,
      brandName,
      locationName: null as null,
      cardName,
      toCardName: isTransfer ? toCardName : null,
      description: description.trim() || null,
      currency: 'GBP',
    }

    if (isEditing) {
      const fullPayload = { id: initialData.id, ...payload }
      if (serverStatus !== 'up') {
        enqueue('Transaction saved', () => new Promise<void>((resolve, reject) =>
          mutateUpdate(fullPayload, { onSuccess: () => resolve(), onError: reject })
        ))
        resetForm()
        onOpenChange(false)
        return
      }
      mutateUpdate(fullPayload, { onSuccess: () => { resetForm(); onOpenChange(false) } })
    } else {
      const fullPayload = { client_uuid: crypto.randomUUID(), ...payload }
      if (serverStatus !== 'up') {
        enqueue('Transaction saved', () => new Promise<void>((resolve, reject) =>
          mutateCreate(fullPayload, { onSuccess: () => resolve(), onError: reject })
        ))
        resetForm()
        onOpenChange(false)
        return
      }
      mutateCreate(fullPayload, { onSuccess: () => { resetForm(); onOpenChange(false) } })
    }
  }

  const isSubmitDisabled = onSave
    ? !amount || parseFloat(amount) <= 0
    : !amount || parseFloat(amount) <= 0 || !cardName || (isTransfer && !toCardName) || isPending

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogPortal>
        <DialogBackdrop />
        <div className="add-transaction-modal__overlay">
        <DialogPopup className="add-transaction-modal__popup">
          <div className="add-transaction-modal">
            <div className="add-transaction-modal__header">
              <DialogTitle>{isEditing ? 'Edit Transaction' : 'Add Transaction'}</DialogTitle>
              <DialogClose render={
                <button className="add-transaction-modal__close-btn" aria-label="Close">
                  <X size={18} />
                </button>
              } />
            </div>

            <div className="add-transaction-modal__content">
            <div className="add-transaction-modal__type-switcher">
              {TYPES.map((t) => (
                <Button
                  key={t}
                  variant={type === t ? 'default' : 'ghost'}
                  size="sm"
                  onClick={() => handleTypeChange(t)}
                >
                  {TYPE_LABELS[t]}
                </Button>
              ))}
            </div>

            <div className="add-transaction-modal__body">
              <div className="add-transaction-modal__field">
                <label className="add-transaction-modal__label">Amount</label>
                <div className="add-transaction-modal__amount-input">
                  <span className="add-transaction-modal__currency-prefix">{currencySymbol}</span>
                  <Input
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="0.00"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    autoFocus
                  />
                </div>
              </div>

              <div className="add-transaction-modal__field">
                <label className="add-transaction-modal__label">Date</label>
                <Input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                />
              </div>

              {!isTransfer && (
                <div className="add-transaction-modal__field">
                  <label className="add-transaction-modal__label">Category</label>
                  <SelectField
                    value={categoryName}
                    placeholder="Select category"
                    options={categories.map((c) => c.name)}
                    onChange={handleCategoryChange}
                  />
                </div>
              )}

              {!isTransfer && categoryName && availableSubcategories.length > 0 && (
                <div className="add-transaction-modal__field">
                  <label className="add-transaction-modal__label">Subcategory</label>
                  <SelectField
                    value={subcategoryName}
                    placeholder="Select subcategory"
                    options={availableSubcategories}
                    onChange={setSubcategoryName}
                  />
                </div>
              )}

              {!isTransfer && (
                <div className="add-transaction-modal__field">
                  <label className="add-transaction-modal__label">Brand</label>
                  <SelectField
                    value={brandName}
                    placeholder="Select brand"
                    options={brands.map((b) => b.name)}
                    onChange={setBrandName}
                  />
                </div>
              )}

              <div className="add-transaction-modal__field">
                <label className="add-transaction-modal__label">{cardLabel}</label>
                <SelectField
                  value={cardName}
                  placeholder="Select card"
                  options={cards.map((c) => c.name)}
                  onChange={setCardName}
                />
              </div>

              {isTransfer && (
                <div className="add-transaction-modal__field">
                  <label className="add-transaction-modal__label">To Card</label>
                  <SelectField
                    value={toCardName}
                    placeholder="Select destination card"
                    options={cards.map((c) => c.name).filter((n) => n !== cardName)}
                    onChange={setToCardName}
                  />
                </div>
              )}

              <div className="add-transaction-modal__field">
                <label className="add-transaction-modal__label">
                  Description
                  <span className="add-transaction-modal__label-hint">(optional)</span>
                </label>
                <textarea
                  className="add-transaction-modal__textarea"
                  placeholder="Add a description..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>
            </div>
            </div>

            <div className="add-transaction-modal__footer">
              <DialogClose render={<Button variant="outline" size="sm">Cancel</Button>} />
              <Button size="sm" onClick={handleSubmit} disabled={isSubmitDisabled}>
                {isPending ? 'Saving...' : isEditing ? 'Save Changes' : 'Save & Close'}
              </Button>
            </div>
          </div>
        </DialogPopup>
        </div>
      </DialogPortal>
    </Dialog>
  )
}
