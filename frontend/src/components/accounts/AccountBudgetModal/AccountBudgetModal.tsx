import { useState } from 'react'
import { ChevronDown, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/Button/Button'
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
import { SAVINGS_ACCOUNT_TYPES, type AccountDto } from '@/api/reference'
import {
  useCreateAccountBudget,
  useUpdateAccountBudget,
  useDeleteAccountBudget,
  type AccountBudgetDto,
  type AccountBudgetType,
  type AccountBudgetPeriod,
} from '@/api/accounts'
import { useCurrency } from '@/context/CurrencyContext'
import './AccountBudgetModal.scss'

const BUDGET_TYPE_LABELS: Record<AccountBudgetType, string> = {
  SPENDING_LIMIT: 'Spending Limit',
  SAVINGS_TARGET: 'Savings Target',
}

const PERIOD_LABELS: Record<AccountBudgetPeriod, string> = {
  WEEKLY: 'Weekly',
  MONTHLY: 'Monthly',
}

function suggestBudgetType(account: AccountDto): AccountBudgetType {
  return SAVINGS_ACCOUNT_TYPES.includes(account.type) ? 'SAVINGS_TARGET' : 'SPENDING_LIMIT'
}

interface AccountBudgetModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  account: AccountDto
  existingBudget?: AccountBudgetDto
}

export function AccountBudgetModal({ open, onOpenChange, account, existingBudget }: AccountBudgetModalProps) {
  const isEditing = existingBudget !== undefined
  const { currencySymbol } = useCurrency()

  const { mutate: mutateCreate, isPending: isCreating } = useCreateAccountBudget()
  const { mutate: mutateUpdate, isPending: isUpdating } = useUpdateAccountBudget()
  const { mutate: mutateDelete, isPending: isDeleting } = useDeleteAccountBudget()
  const isPending = isCreating || isUpdating || isDeleting

  const [amount, setAmount] = useState(existingBudget?.amount?.toString() ?? '')
  const [budgetType, setBudgetType] = useState<AccountBudgetType>(
    existingBudget?.budgetType ?? suggestBudgetType(account),
  )
  const [period, setPeriod] = useState<AccountBudgetPeriod>(
    existingBudget?.period ?? 'MONTHLY',
  )

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen) {
      setAmount('')
      setBudgetType(suggestBudgetType(account))
      setPeriod('MONTHLY')
    }
    onOpenChange(nextOpen)
  }

  function handleSubmit() {
    const parsedAmount = parseFloat(amount)
    if (!parsedAmount || parsedAmount <= 0) return

    if (isEditing) {
      mutateUpdate(
        { id: existingBudget.id, amount: parsedAmount, budgetType, period },
        { onSuccess: () => handleOpenChange(false) },
      )
    } else {
      mutateCreate(
        { accountId: account.id, amount: parsedAmount, budgetType, period },
        { onSuccess: () => handleOpenChange(false) },
      )
    }
  }

  function handleDelete() {
    if (!existingBudget) return
    mutateDelete(existingBudget.id, { onSuccess: () => handleOpenChange(false) })
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogPortal>
        <DialogBackdrop />
        <div className="account-budget-modal__overlay">
          <DialogPopup className="account-budget-modal__popup">
            <div className="account-budget-modal">
              <div className="account-budget-modal__header">
                <DialogTitle className="account-budget-modal__title">
                  {isEditing ? 'Edit Budget' : 'Set Budget'} — {account.name}
                </DialogTitle>
                <DialogClose render={
                  <button className="account-budget-modal__close-btn" aria-label="Close">
                    <X size={18} />
                  </button>
                } />
              </div>

              <div className="account-budget-modal__content">
                <div className="account-budget-modal__body">
                  <div className="account-budget-modal__field">
                    <label className="account-budget-modal__label">Budget Type</label>
                    <DropdownMenu>
                      <DropdownMenuTrigger className={cn('account-budget-modal__select-trigger')}>
                        <span>{BUDGET_TYPE_LABELS[budgetType]}</span>
                        <ChevronDown size={16} />
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="start" className="account-budget-modal__dropdown-content">
                        {(Object.keys(BUDGET_TYPE_LABELS) as AccountBudgetType[]).map((t) => (
                          <DropdownMenuItem key={t} onClick={() => setBudgetType(t)}>
                            {BUDGET_TYPE_LABELS[t]}
                          </DropdownMenuItem>
                        ))}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>

                  <div className="account-budget-modal__field">
                    <label className="account-budget-modal__label">Period</label>
                    <DropdownMenu>
                      <DropdownMenuTrigger className={cn('account-budget-modal__select-trigger')}>
                        <span>{PERIOD_LABELS[period]}</span>
                        <ChevronDown size={16} />
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="start" className="account-budget-modal__dropdown-content">
                        {(Object.keys(PERIOD_LABELS) as AccountBudgetPeriod[]).map((p) => (
                          <DropdownMenuItem key={p} onClick={() => setPeriod(p)}>
                            {PERIOD_LABELS[p]}
                          </DropdownMenuItem>
                        ))}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>

                  <div className="account-budget-modal__field">
                    <label className="account-budget-modal__label">
                      {budgetType === 'SAVINGS_TARGET' ? 'Savings Target' : 'Spending Limit'}
                    </label>
                    <div className="account-budget-modal__amount-wrapper">
                      <span className="account-budget-modal__amount-prefix">{currencySymbol}</span>
                      <input
                        className="account-budget-modal__amount-input"
                        type="number"
                        min="0.01"
                        step="0.01"
                        placeholder="0.00"
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        autoFocus
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="account-budget-modal__footer">
                {isEditing && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleDelete}
                    disabled={isPending}
                    className="account-budget-modal__delete-btn"
                  >
                    Remove Budget
                  </Button>
                )}
                <div className="account-budget-modal__footer-right">
                  <DialogClose render={<Button variant="outline" size="sm">Cancel</Button>} />
                  <Button
                    size="sm"
                    onClick={handleSubmit}
                    disabled={!amount || parseFloat(amount) <= 0 || isPending}
                  >
                    {isPending ? 'Saving...' : 'Save & Close'}
                  </Button>
                </div>
              </div>
            </div>
          </DialogPopup>
        </div>
      </DialogPortal>
    </Dialog>
  )
}
