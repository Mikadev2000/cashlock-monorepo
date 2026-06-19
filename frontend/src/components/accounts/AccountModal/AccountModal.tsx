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
import {
  useCreateAccount,
  useUpdateAccount,
  ACCOUNT_TYPE_LABELS,
  type AccountDto,
  type AccountType,
} from '@/api/reference'
import { useCurrency } from '@/context/CurrencyContext'
import './AccountModal.scss'

const ACCOUNT_TYPES = Object.keys(ACCOUNT_TYPE_LABELS) as AccountType[]

interface AccountModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialData?: AccountDto
}

export function AccountModal({ open, onOpenChange, initialData }: AccountModalProps) {
  const isEditing = initialData !== undefined
  const { currencySymbol } = useCurrency()
  const { mutate: mutateCreate, isPending: isCreating } = useCreateAccount()
  const { mutate: mutateUpdate, isPending: isUpdating } = useUpdateAccount()
  const isPending = isCreating || isUpdating

  const [name, setName] = useState(initialData?.name ?? '')
  const [type, setType] = useState<AccountType>(initialData?.type ?? 'CURRENT')
  const [institution, setInstitution] = useState(initialData?.institution ?? '')
  const [initialBalance, setInitialBalance] = useState(
    initialData?.initialBalance?.toString() ?? '0',
  )
  const [isDefault, setIsDefault] = useState(initialData?.isDefault ?? false)

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen) {
      setName('')
      setType('CURRENT')
      setInstitution('')
      setInitialBalance('0')
      setIsDefault(false)
    }
    onOpenChange(nextOpen)
  }

  function handleSubmit() {
    if (!name.trim()) return
    const payload = {
      name: name.trim(),
      type,
      institution: institution.trim() || null,
      initialBalance: parseFloat(initialBalance) || 0,
      currency: 'GBP',
      isDefault,
    }
    if (isEditing) {
      mutateUpdate(
        { id: initialData.id, ...payload },
        { onSuccess: () => handleOpenChange(false) },
      )
    } else {
      mutateCreate(payload, { onSuccess: () => handleOpenChange(false) })
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogPortal>
        <DialogBackdrop />
        <div className="account-modal__overlay">
          <DialogPopup className="account-modal__popup">
            <div className="account-modal">
              <div className="account-modal__header">
                <DialogTitle className="account-modal__title">
                  {isEditing ? 'Edit Account' : 'Add Account'}
                </DialogTitle>
                <DialogClose render={
                  <button className="account-modal__close-btn" aria-label="Close">
                    <X size={18} />
                  </button>
                } />
              </div>

              <div className="account-modal__content">
                <div className="account-modal__body">
                  <div className="account-modal__field">
                    <label className="account-modal__label">Name</label>
                    <Input
                      placeholder="e.g. HSBC Main Account"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      autoFocus
                    />
                  </div>

                  <div className="account-modal__field">
                    <label className="account-modal__label">Account Type</label>
                    <DropdownMenu>
                      <DropdownMenuTrigger
                        className={cn('account-modal__select-trigger')}
                      >
                        <span>{ACCOUNT_TYPE_LABELS[type]}</span>
                        <ChevronDown size={16} />
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="start" className="account-modal__dropdown-content">
                        {ACCOUNT_TYPES.map((t) => (
                          <DropdownMenuItem key={t} onClick={() => setType(t)}>
                            {ACCOUNT_TYPE_LABELS[t]}
                          </DropdownMenuItem>
                        ))}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>

                  <div className="account-modal__field">
                    <label className="account-modal__label">
                      Institution
                      <span className="account-modal__label-hint">(optional)</span>
                    </label>
                    <Input
                      placeholder="e.g. HSBC, Monzo, Vanguard"
                      value={institution}
                      onChange={(e) => setInstitution(e.target.value)}
                    />
                  </div>

                  <div className="account-modal__field">
                    <label className="account-modal__label">
                      Initial Balance
                    </label>
                    <div className="account-modal__amount-wrapper">
                      <span className="account-modal__amount-prefix">{currencySymbol}</span>
                      <input
                        className="account-modal__amount-input"
                        type="number"
                        step="0.01"
                        placeholder="0.00"
                        value={initialBalance}
                        onChange={(e) => setInitialBalance(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="account-modal__field">
                    <label className="account-modal__checkbox-row">
                      <input
                        type="checkbox"
                        checked={isDefault}
                        onChange={(e) => setIsDefault(e.target.checked)}
                      />
                      <span>Set as default account</span>
                    </label>
                  </div>
                </div>
              </div>

              <div className="account-modal__footer">
                <DialogClose render={<Button variant="outline" size="sm">Cancel</Button>} />
                <Button size="sm" onClick={handleSubmit} disabled={!name.trim() || isPending}>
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
