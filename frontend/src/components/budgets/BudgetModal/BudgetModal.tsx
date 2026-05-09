import { useState } from 'react'
import { X } from 'lucide-react'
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
import { cn } from '@/lib/utils'
import { ChevronDown } from 'lucide-react'
import { useCategories } from '@/api/reference'
import { useCreateBudget, useUpdateBudget } from '@/api/budgets'
import { useCurrency } from '@/context/CurrencyContext'
import type { BudgetDto } from '@/api/budgets'
import '../../categories/CategoryModal.scss'
import './BudgetModal.scss'

interface BudgetModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialData?: BudgetDto
  budgetedCategoryIds: string[]
}

export function BudgetModal({ open, onOpenChange, initialData, budgetedCategoryIds }: BudgetModalProps) {
  const isEditing = initialData !== undefined
  const { currencySymbol } = useCurrency()
  const { mutate: mutateCreate, isPending: isCreating } = useCreateBudget()
  const { mutate: mutateUpdate, isPending: isUpdating } = useUpdateBudget()
  const { data: categories = [] } = useCategories()
  const isPending = isCreating || isUpdating

  const availableCategories = isEditing
    ? categories
    : categories.filter((c) => !budgetedCategoryIds.includes(c.id))

  const [categoryId, setCategoryId] = useState<string | null>(initialData?.categoryId ?? null)
  const [amount, setAmount] = useState(initialData ? String(initialData.amount) : '')
  const [rollover, setRollover] = useState(initialData?.rollover ?? true)
  const [rolloverCap, setRolloverCap] = useState(
    initialData?.rolloverCap != null ? String(initialData.rolloverCap) : ''
  )

  const selectedCategoryName = isEditing
    ? initialData.categoryName
    : (categories.find((c) => c.id === categoryId)?.name ?? null)

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen) {
      if (!isEditing) setCategoryId(null)
      setAmount(initialData ? String(initialData.amount) : '')
      setRollover(initialData?.rollover ?? true)
      setRolloverCap(initialData?.rolloverCap != null ? String(initialData.rolloverCap) : '')
    }
    onOpenChange(nextOpen)
  }

  function handleSubmit() {
    const parsedAmount = parseFloat(amount)
    if (isNaN(parsedAmount) || parsedAmount <= 0) return

    const parsedCap = rollover && rolloverCap.trim() !== ''
      ? parseFloat(rolloverCap)
      : null
    if (parsedCap !== null && (isNaN(parsedCap) || parsedCap < 0)) return

    if (isEditing) {
      mutateUpdate(
        { id: initialData.id, amount: parsedAmount, rollover, rolloverCap: parsedCap },
        { onSuccess: () => handleOpenChange(false) },
      )
    } else {
      if (!categoryId) return
      mutateCreate(
        { categoryId, amount: parsedAmount, rollover, rolloverCap: parsedCap },
        { onSuccess: () => handleOpenChange(false) },
      )
    }
  }

  const isSubmitDisabled = isPending
    || !amount || parseFloat(amount) <= 0
    || (!isEditing && !categoryId)

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogPortal>
        <DialogBackdrop />
        <div className="category-modal__overlay">
          <DialogPopup className="category-modal__popup">
            <div className="category-modal">
              <div className="category-modal__header">
                <DialogTitle className="category-modal__title">
                  {isEditing ? 'Edit Budget' : 'Add Budget'}
                </DialogTitle>
                <DialogClose render={
                  <button className="category-modal__close-btn" aria-label="Close">
                    <X size={18} />
                  </button>
                } />
              </div>

              <div className="category-modal__content">
                <div className="category-modal__body">
                  <div className="category-modal__field">
                    <label className="category-modal__label">Category</label>
                    {isEditing ? (
                      <span className="budget-modal__category-readonly">{initialData.categoryName}</span>
                    ) : (
                      <DropdownMenu>
                        <DropdownMenuTrigger
                          className={cn(
                            'category-modal__select-trigger',
                            !selectedCategoryName && 'category-modal__select-trigger--placeholder',
                          )}
                        >
                          <span>{selectedCategoryName ?? 'Select category'}</span>
                          <ChevronDown size={16} />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="start" className="category-modal__dropdown-content">
                          {availableCategories.map((cat) => (
                            <DropdownMenuItem key={cat.id} onClick={() => setCategoryId(cat.id)}>
                              {cat.name}
                            </DropdownMenuItem>
                          ))}
                          {availableCategories.length === 0 && (
                            <DropdownMenuItem disabled>All categories budgeted</DropdownMenuItem>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    )}
                  </div>

                  <div className="category-modal__field">
                    <label className="category-modal__label">Monthly Amount</label>
                    <div className="budget-modal__amount-row">
                      <span className="budget-modal__currency-prefix">{currencySymbol}</span>
                      <Input
                        type="number"
                        step="0.01"
                        min="0.01"
                        placeholder="0.00"
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        autoFocus={isEditing}
                      />
                    </div>
                  </div>

                  <label className="category-modal__checkbox-row">
                    <input
                      type="checkbox"
                      className="category-modal__checkbox"
                      checked={rollover}
                      onChange={(e) => setRollover(e.target.checked)}
                    />
                    <span className="category-modal__checkbox-text">Roll over unused budget</span>
                  </label>

                  {rollover && (
                    <div className="category-modal__field">
                      <label className="category-modal__label">
                        Rollover cap
                        <span className="category-modal__label-hint">(optional)</span>
                      </label>
                      <div className="budget-modal__amount-row">
                        <span className="budget-modal__currency-prefix">{currencySymbol}</span>
                        <Input
                          type="number"
                          step="0.01"
                          min="0"
                          placeholder="No limit"
                          value={rolloverCap}
                          onChange={(e) => setRolloverCap(e.target.value)}
                        />
                      </div>
                      <p className="budget-modal__cap-hint">
                        Limits how much unused budget can carry forward each month
                      </p>
                    </div>
                  )}
                </div>
              </div>

              <div className="category-modal__footer">
                <DialogClose render={<Button variant="outline" size="sm">Cancel</Button>} />
                <Button size="sm" onClick={handleSubmit} disabled={isSubmitDisabled}>
                  {isPending ? 'Saving...' : 'Save & Close'}
                </Button>
              </div>
            </div>
          </DialogPopup>
        </div>
      </DialogPortal>
    </Dialog>
  )
}
