import { useState, useEffect, useMemo, useRef } from 'react'
import { ChevronDown, CircleX, X } from 'lucide-react'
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
import { useCategories, useCards, useAccounts, useBrands, useLocations, withIcon } from '@/api/reference'
import { useBudgetStatus } from '@/api/budgets'
import { useAccountBudgets } from '@/api/accounts'
import { useCurrency } from '@/context/CurrencyContext'
import { useServerStatus } from '@/context/ServerStatusContext'
import { CategoryModal } from '@/components/categories/CategoryModal/CategoryModal'
import { SubcategoryModal } from '@/components/categories/SubcategoryModal/SubcategoryModal'
import { BrandModal } from '@/components/categories/BrandModal/BrandModal'
import { LocationModal } from '@/components/categories/LocationModal/LocationModal'
import type { Transaction, TransactionType } from '@/types/transaction'
import { todayLocalISO } from '@/lib/dates'
import { useIdempotencyKey } from './useIdempotencyKey'
import './TransactionModal.scss'

interface TransactionModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialData?: Transaction
  forceCreate?: boolean
  onSave?: (tx: Transaction) => void
}

function SelectField({
  value,
  placeholder,
  options,
  labels,
  onChange,
  onCreateNew,
  createLabel,
}: {
  value: string | null
  placeholder: string
  options: string[]
  labels?: string[]
  onChange: (value: string | null) => void
  onCreateNew?: () => void
  createLabel?: string
}) {
  const sortedPairs = [...options.map((opt, i) => ({ opt, label: labels?.[i] ?? opt }))]
    .sort((a, b) => a.opt.localeCompare(b.opt))
  const displayValue = value !== null ? (labels?.[options.indexOf(value)] ?? value) : null

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={cn(
          'add-transaction-modal__select-trigger',
          !value && 'add-transaction-modal__select-trigger--placeholder',
        )}
      >
        <span>{displayValue ?? placeholder}</span>
        <span className="add-transaction-modal__select-icons">
          {value !== null && (
            <span
              role="button"
              tabIndex={0}
              className="add-transaction-modal__select-clear"
              onClick={(e) => { e.stopPropagation(); onChange(null) }}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.stopPropagation(); onChange(null) } }}
              aria-label="Clear selection"
            >
              <CircleX size={13} />
            </span>
          )}
          <ChevronDown size={16} />
        </span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="add-transaction-modal__dropdown-content">
        {onCreateNew && (
          <>
            <DropdownMenuItem onClick={onCreateNew} className="add-transaction-modal__create-item">
              {createLabel ?? 'New...'}
            </DropdownMenuItem>
            <div className="add-transaction-modal__dropdown-divider" />
          </>
        )}
        {sortedPairs.map(({ opt, label }) => (
          <DropdownMenuItem
            key={opt}
            onClick={() => onChange(opt)}
            className={opt === value ? 'add-transaction-modal__dropdown-item--selected' : undefined}
          >
            {label}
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

export function TransactionModal({ open, onOpenChange, initialData, forceCreate, onSave }: TransactionModalProps) {
  const isEditing = !forceCreate && initialData !== undefined
  const { currency, currencySymbol } = useCurrency()
  const { mutate: mutateCreate, isPending: isCreating } = useAddTransaction()
  const { mutate: mutateUpdate, isPending: isUpdating } = useUpdateTransaction()
  const { serverStatus, enqueue } = useServerStatus()
  const { data: categoriesData = [] } = useCategories()
  const { data: cardsData = [] } = useCards()
  const { data: accountsData = [] } = useAccounts()
  const { data: brandsData = [] } = useBrands()
  const { data: locationsData = [] } = useLocations()
  const categories = categoriesData
  const cards = cardsData
  const brands = brandsData
  const noData = serverStatus !== 'up' && cards.length === 0
  const isPending = isCreating || isUpdating
  const idempotency = useIdempotencyKey()

  useEffect(() => {
    if (open && !isEditing) {
      setDate(todayLocalISO())
      const defaultCard = cardsData.find((c) => c.isDefault)
      if (defaultCard) setCardName(defaultCard.name)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  const [type, setType] = useState<TransactionType>(initialData?.type ?? 'EXPENSE')
  const [amount, setAmount] = useState(initialData ? String(initialData.amount) : '')
  const [date, setDate] = useState(
    !forceCreate && initialData?.date ? initialData.date : todayLocalISO()
  )
  const [categoryName, setCategoryName] = useState<string | null>(initialData?.categoryName ?? null)
  const [subcategoryName, setSubcategoryName] = useState<string | null>(initialData?.subcategoryName ?? null)
  const [brandName, setBrandName] = useState<string | null>(initialData?.brandName ?? null)
  const [cardName, setCardName] = useState<string | null>(initialData?.cardName ?? null)
  const [toCardName, setToCardName] = useState<string | null>(initialData?.toCardName ?? null)
  const [accountId, setAccountId] = useState<string | null>(initialData?.accountId ?? null)
  const [locationName, setLocationName] = useState<string | null>(initialData?.locationName ?? null)
  const [description, setDescription] = useState(initialData?.description ?? '')

  const [logAnother, setLogAnother] = useState(false)
  const amountInputRef = useRef<HTMLInputElement | null>(null)

  const [categoryModalOpen, setCategoryModalOpen] = useState(false)
  const [subcategoryModalOpen, setSubcategoryModalOpen] = useState(false)
  const [brandModalOpen, setBrandModalOpen] = useState(false)
  const [locationModalOpen, setLocationModalOpen] = useState(false)

  const isTransfer = type === 'TRANSFER'
  const cardLabel = type === 'EXPENSE' ? 'Payment Method' : type === 'INCOME' ? 'Income To' : 'From Card'
  const selectedCategory = categories.find((c) => c.name === categoryName)
  const selectedCard = cards.find((c) => c.name === cardName)
  const derivedAccountName = selectedCard?.accountName ?? null

  const today = useMemo(() => new Date(), [])
  const currentYear  = today.getFullYear()
  const currentMonth = today.getMonth() + 1
  const selectedCategoryId = useMemo(
    () => type === 'EXPENSE' ? (categories.find((c) => c.name === categoryName)?.id ?? null) : null,
    [type, categoryName, categories],
  )
  const { data: budgetStatus } = useBudgetStatus(selectedCategoryId, null, currentYear, currentMonth)
  const budgetWarning = useMemo(() => {
    if (!budgetStatus || !amount) return null
    const parsed = parseFloat(amount)
    if (isNaN(parsed) || parsed <= 0) return null
    const baseSpent = isEditing ? budgetStatus.spent - (initialData?.amount ?? 0) : budgetStatus.spent
    const projected = baseSpent + parsed
    if (projected > budgetStatus.effectiveAmount) {
      const overage = (projected - budgetStatus.effectiveAmount).toFixed(2)
      return `This will put "${budgetStatus.categoryName}" ${currencySymbol}${overage} over budget this month`
    }
    return null
  }, [budgetStatus, amount, isEditing, initialData, currencySymbol])

  const { data: accountBudgets = [] } = useAccountBudgets(currentYear, currentMonth)
  const accountBudgetWarning = useMemo(() => {
    if (type !== 'EXPENSE' || !amount) return null
    const parsed = parseFloat(amount)
    if (isNaN(parsed) || parsed <= 0) return null
    const effectiveAccountId = selectedCard?.accountId ?? accountId
    if (!effectiveAccountId) return null
    const ab = accountBudgets.find(
      (b) => b.accountId === effectiveAccountId && b.budgetType === 'SPENDING_LIMIT',
    )
    if (!ab) return null
    const baseProgress = isEditing ? ab.progress - (initialData?.amount ?? 0) : ab.progress
    const projected = baseProgress + parsed
    if (projected > ab.amount) {
      const overage = (projected - ab.amount).toFixed(2)
      const periodLabel = ab.period === 'WEEKLY' ? 'weekly' : 'monthly'
      return `This will put "${ab.accountName}" ${currencySymbol}${overage} over the ${periodLabel} spending limit`
    }
    return null
  }, [accountBudgets, type, amount, selectedCard, accountId, isEditing, initialData, currencySymbol])
  const availableSubcategories = selectedCategory?.subcategories.map((s) => s.name) ?? []
  const availableBrands = selectedCategory
    ? brands.filter((b) => b.categoryId === null || b.categoryId === selectedCategory.id)
    : brands

  function resetForm() {
    idempotency.clear()
    setType('EXPENSE')
    setAmount('')
    setDate(todayLocalISO())
    setCategoryName(null)
    setSubcategoryName(null)
    setBrandName(null)
    setCardName(null)
    setToCardName(null)
    setAccountId(null)
    setLocationName(null)
    setDescription('')
  }

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen) resetForm()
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
    const newCategory = categories.find((c) => c.name === name)
    setCategoryName(name)
    setSubcategoryName(null)
    if (brandName) {
      const brand = brands.find((b) => b.name === brandName)
      if (brand && newCategory && brand.categoryId !== null && brand.categoryId !== newCategory.id) {
        setBrandName(null)
      }
    }
  }

  function handleSubmit() {
    const parsedAmount = parseFloat(amount)
    if (isNaN(parsedAmount) || parsedAmount <= 0) return

    if (onSave) {
      onSave({
        id: isEditing ? initialData.id : crypto.randomUUID(),
        amount: parsedAmount,
        date,
        createdAt: isEditing ? initialData.createdAt : new Date().toISOString(),
        type,
        categoryName,
        subcategoryName,
        brandName,
        locationName,
        cardName,
        toCardName: isTransfer ? toCardName : null,
        accountId,
        description: description.trim() || null,
        currency,
      })
      resetForm()
      onOpenChange(false)
      return
    }

    if (!cardName && !accountId) return
    if (isTransfer && !toCardName) return

    const payload = {
      amount: parsedAmount,
      date,
      type,
      categoryName,
      subcategoryName,
      brandName,
      locationName,
      cardName,
      toCardName: isTransfer ? toCardName : null,
      accountId: accountId,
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
      const fullPayload = { clientUuid: idempotency.keyFor(payload), ...payload }
      if (serverStatus !== 'up') {
        enqueue('Transaction saved', () => new Promise<void>((resolve, reject) =>
          mutateCreate(fullPayload, { onSuccess: () => resolve(), onError: reject })
        ))
        resetForm()
        onOpenChange(false)
        return
      }
      mutateCreate(fullPayload, {
        onSuccess: () => {
          resetForm()
          if (logAnother) {
            const defaultCard = cardsData.find((c) => c.isDefault)
            if (defaultCard) setCardName(defaultCard.name)
            requestAnimationFrame(() => amountInputRef.current?.focus())
          } else {
            onOpenChange(false)
          }
        },
      })
    }
  }

  const isSubmitDisabled = onSave
    ? !amount || parseFloat(amount) <= 0
    : !amount || parseFloat(amount) <= 0 || (!cardName && !accountId) || (isTransfer && !toCardName) || isPending

  return (
  <>
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogPortal>
        <DialogBackdrop />
        <div className="add-transaction-modal__overlay">
        <DialogPopup className="add-transaction-modal__popup">
          <div className="add-transaction-modal">
            {logAnother && isPending && (
              <div className="add-transaction-modal__saving-overlay">
                <span className="add-transaction-modal__saving-spinner" />
              </div>
            )}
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
                    ref={amountInputRef}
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

              {budgetWarning && (
                <p className="add-transaction-modal__budget-warning">{budgetWarning}</p>
              )}
              {accountBudgetWarning && (
                <p className="add-transaction-modal__budget-warning">{accountBudgetWarning}</p>
              )}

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
                    labels={categories.map((c) => withIcon(c.icon, c.name))}
                    onChange={handleCategoryChange}
                    onCreateNew={() => setCategoryModalOpen(true)}
                    createLabel="New Category"
                  />
                </div>
              )}

              {!isTransfer && categoryName && (
                <div className="add-transaction-modal__field">
                  <label className="add-transaction-modal__label">Subcategory</label>
                  <SelectField
                    value={subcategoryName}
                    placeholder="Select subcategory"
                    options={availableSubcategories}
                    labels={selectedCategory?.subcategories.map((s) => withIcon(s.icon, s.name))}
                    onChange={setSubcategoryName}
                    onCreateNew={() => setSubcategoryModalOpen(true)}
                    createLabel="New Subcategory"
                  />
                </div>
              )}

              {!isTransfer && (
                <div className="add-transaction-modal__field">
                  <label className="add-transaction-modal__label">Brand</label>
                  <SelectField
                    value={brandName}
                    placeholder="Select brand"
                    options={availableBrands.map((b) => b.name)}
                    onChange={setBrandName}
                    onCreateNew={() => setBrandModalOpen(true)}
                    createLabel="New Brand"
                  />
                </div>
              )}

              <div className="add-transaction-modal__field">
                <label className="add-transaction-modal__label">
                  Location
                  <span className="add-transaction-modal__label-hint">(optional)</span>
                </label>
                <SelectField
                  value={locationName}
                  placeholder="Select location"
                  options={locationsData.map((l) => l.name)}
                  onChange={setLocationName}
                  onCreateNew={() => setLocationModalOpen(true)}
                  createLabel="New Location"
                />
              </div>

              <div className="add-transaction-modal__field">
                <label className="add-transaction-modal__label">{cardLabel}</label>
                {noData
                  ? <p className="add-transaction-modal__no-data">Cards will load when the server starts</p>
                  : <SelectField
                      value={cardName}
                      placeholder="Select card"
                      options={cards.map((c) => c.name)}
                      onChange={(val) => { setCardName(val); if (val) setAccountId(null) }}
                    />
                }
                {derivedAccountName && (
                  <p className="add-transaction-modal__account-hint">Account: {derivedAccountName}</p>
                )}
              </div>

              {!cardName && accountsData.length > 0 && (
                <div className="add-transaction-modal__field">
                  <label className="add-transaction-modal__label">
                    Account
                    <span className="add-transaction-modal__label-hint">(if no card)</span>
                  </label>
                  <SelectField
                    value={accountId}
                    placeholder="Select account"
                    options={accountsData.map((a) => a.id)}
                    labels={accountsData.map((a) => a.name)}
                    onChange={setAccountId}
                  />
                </div>
              )}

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
              {!isEditing && !onSave && (
                <label className="add-transaction-modal__log-another">
                  <input
                    type="checkbox"
                    className="add-transaction-modal__log-another-checkbox"
                    checked={logAnother}
                    onChange={(e) => setLogAnother(e.target.checked)}
                  />
                  <span>Log another</span>
                </label>
              )}
              <div className="add-transaction-modal__footer-actions">
                <DialogClose render={<Button variant="outline" size="sm">Cancel</Button>} />
                <Button size="sm" onClick={handleSubmit} disabled={isSubmitDisabled}>
                  {isPending ? 'Saving...' : isEditing ? 'Save Changes' : logAnother ? 'Save & Log Another' : 'Save & Close'}
                </Button>
              </div>
            </div>
          </div>
        </DialogPopup>
        </div>
      </DialogPortal>
    </Dialog>

    <CategoryModal
      open={categoryModalOpen}
      onOpenChange={setCategoryModalOpen}
      onCreated={(name) => { setCategoryName(name); setSubcategoryName(null) }}
    />
    <SubcategoryModal
      key={`subcategory-${selectedCategory?.id ?? 'no-category'}`}
      open={subcategoryModalOpen}
      onOpenChange={setSubcategoryModalOpen}
      defaultCategoryId={selectedCategory?.id}
      onCreated={(name) => setSubcategoryName(name)}
    />
    <BrandModal
      key={`brand-${selectedCategory?.id ?? 'no-category'}`}
      open={brandModalOpen}
      onOpenChange={setBrandModalOpen}
      defaultCategoryId={selectedCategory?.id}
      onCreated={(name) => setBrandName(name)}
    />
    <LocationModal
      open={locationModalOpen}
      onOpenChange={setLocationModalOpen}
      onCreated={(name) => setLocationName(name)}
    />
  </>
  )
}
