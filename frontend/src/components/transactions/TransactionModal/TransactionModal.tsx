import { useState } from 'react'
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
import type { Transaction, TransactionType } from '@/types/transaction'
import './TransactionModal.scss'

interface TransactionModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialData?: Transaction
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
  DEBIT: 'Expense',
  CREDIT: 'Income',
  TRANSFER: 'Transfer',
}

const TYPES: TransactionType[] = ['DEBIT', 'CREDIT', 'TRANSFER']

export function TransactionModal({ open, onOpenChange, initialData }: TransactionModalProps) {
  const isEditing = initialData !== undefined
  const { mutate: mutateCreate, isPending: isCreating } = useAddTransaction()
  const { mutate: mutateUpdate, isPending: isUpdating } = useUpdateTransaction()
  const { data: categories = [] } = useCategories()
  const { data: cards = [] } = useCards()
  const { data: brands = [] } = useBrands()
  const isPending = isCreating || isUpdating

  const [type, setType] = useState<TransactionType>('DEBIT')
  const [amount, setAmount] = useState('')
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [categoryName, setCategoryName] = useState<string | null>(null)
  const [subcategoryName, setSubcategoryName] = useState<string | null>(null)
  const [brandName, setBrandName] = useState<string | null>(null)
  const [cardName, setCardName] = useState<string | null>(null)
  const [toCardName, setToCardName] = useState<string | null>(null)
  const [description, setDescription] = useState('')

  const isTransfer = type === 'TRANSFER'
  const cardLabel = type === 'DEBIT' ? 'Payment Method' : type === 'CREDIT' ? 'Income To' : 'From Card'
  const availableSubcategories =
    categories.find((c) => c.name === categoryName)?.subcategories.map((s) => s.name) ?? []

  function resetForm() {
    setType('DEBIT')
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
      setType(initialData.type ?? 'DEBIT')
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
      mutateUpdate(
        { id: initialData.id, ...payload },
        { onSuccess: () => { resetForm(); onOpenChange(false) } },
      )
    } else {
      mutateCreate(
        { client_uuid: crypto.randomUUID(), ...payload },
        { onSuccess: () => { resetForm(); onOpenChange(false) } },
      )
    }
  }

  const isSubmitDisabled =
    !amount || parseFloat(amount) <= 0 || !cardName || (isTransfer && !toCardName) || isPending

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
                  <span className="add-transaction-modal__currency-prefix">£</span>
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
