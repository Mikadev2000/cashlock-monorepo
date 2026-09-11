import { useEffect, useState } from 'react'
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
import { useCreateCard, useUpdateCard, useAccounts } from '@/api/reference'
import { useCurrency } from '@/context/CurrencyContext'
import { useServerStatus } from '@/context/ServerStatusContext'
import type { CardDto } from '@/api/reference'
import '../CardModal.scss'

const CARD_TYPES = ['Debit', 'Credit', 'Cash', 'Savings', 'Prepaid']

const PRESET_COLORS = [
  '#ef5350',
  '#42a5f5',
  '#66bb6a',
  '#ffa726',
  '#ab47bc',
  '#26a69a',
  '#8d6e63',
  '#9e9e9e',
]

interface CardModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialData?: CardDto
}

export function CardModal({ open, onOpenChange, initialData }: CardModalProps) {
  const isEditing = initialData !== undefined
  const { currencySymbol } = useCurrency()
  const { mutate: mutateCreate, isPending: isCreating } = useCreateCard()
  const { mutate: mutateUpdate, isPending: isUpdating } = useUpdateCard()
  const { serverStatus, enqueue } = useServerStatus()
  const { data: accounts = [] } = useAccounts()
  const isPending = isCreating || isUpdating

  const [name, setName] = useState(initialData?.name ?? '')
  const [type, setType] = useState<string | null>(initialData?.type ?? null)
  const [lastFour, setLastFour] = useState(initialData?.lastFour ?? '')
  const [color, setColor] = useState(initialData?.color ?? PRESET_COLORS[7])
  const [isDefault, setIsDefault] = useState(initialData?.isDefault ?? false)
  const [value, setValue] = useState(initialData?.value?.toString() ?? '0')
  const [accountId, setAccountId] = useState<string | null>(initialData?.accountId ?? null)

  useEffect(() => {
    if (open && !isEditing) {
      const defaultAccount = accounts.find((a) => a.isDefault)
      if (defaultAccount) setAccountId(defaultAccount.id)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen) {
      setName('')
      setType(null)
      setLastFour('')
      setColor(PRESET_COLORS[7])
      setIsDefault(false)
      setValue('0')
      setAccountId(null)
    }
    onOpenChange(nextOpen)
  }

  function handleLastFourChange(raw: string) {
    const digits = raw.replace(/\D/g, '').slice(0, 4)
    setLastFour(digits)
  }

  function handleSubmit() {
    if (!name.trim()) return
    const payload = {
      name: name.trim(),
      type: type,
      lastFour: type === 'Cash' ? null : (lastFour || null),
      color: color,
      isDefault: isDefault,
      value: parseFloat(value) || 0,
      accountId: accountId,
    }
    if (isEditing) {
      const fullPayload = { id: initialData.id, ...payload }
      if (serverStatus !== 'up') {
        enqueue('Card saved', () => new Promise<void>((resolve, reject) =>
          mutateUpdate(fullPayload, { onSuccess: () => resolve(), onError: reject })
        ))
        handleOpenChange(false)
        return
      }
      mutateUpdate(fullPayload, { onSuccess: () => handleOpenChange(false) })
    } else {
      if (serverStatus !== 'up') {
        enqueue('Card saved', () => new Promise<void>((resolve, reject) =>
          mutateCreate(payload, { onSuccess: () => resolve(), onError: reject })
        ))
        handleOpenChange(false)
        return
      }
      mutateCreate(payload, { onSuccess: () => handleOpenChange(false) })
    }
  }

  const isSubmitDisabled = !name.trim() || isPending

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogPortal>
        <DialogBackdrop />
        <div className="card-modal__overlay">
          <DialogPopup className="card-modal__popup">
            <div className="card-modal">
              <div className="card-modal__header">
                <DialogTitle className="card-modal__title">
                  {isEditing ? 'Edit Card' : 'Add Card'}
                </DialogTitle>
                <DialogClose render={
                  <button className="card-modal__close-btn" aria-label="Close">
                    <X size={18} />
                  </button>
                } />
              </div>

              <div className="card-modal__content">
                <div className="card-modal__body">
                  <div className="card-modal__field">
                    <label className="card-modal__label">Name</label>
                    <Input
                      placeholder="e.g. Chase Sapphire"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      autoFocus
                    />
                  </div>

                  <div className="card-modal__field">
                    <label className="card-modal__label">Type</label>
                    <DropdownMenu>
                      <DropdownMenuTrigger
                        className={cn(
                          'card-modal__select-trigger',
                          !type && 'card-modal__select-trigger--placeholder',
                        )}
                      >
                        <span>{type ?? 'Select type'}</span>
                        <ChevronDown size={16} />
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="start" className="card-modal__dropdown-content">
                        {type && (
                          <DropdownMenuItem onClick={() => setType(null)}>None</DropdownMenuItem>
                        )}
                        {CARD_TYPES.map((t) => (
                          <DropdownMenuItem key={t} onClick={() => setType(t)}>
                            {t}
                          </DropdownMenuItem>
                        ))}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>

                  {accounts.length > 0 && (
                    <div className="card-modal__field">
                      <label className="card-modal__label">
                        Account
                        <span className="card-modal__label-hint">(optional)</span>
                      </label>
                      <DropdownMenu>
                        <DropdownMenuTrigger
                          className={cn(
                            'card-modal__select-trigger',
                            !accountId && 'card-modal__select-trigger--placeholder',
                          )}
                        >
                          <span>
                            {accountId
                              ? (accounts.find(a => a.id === accountId)?.name ?? 'Select account')
                              : 'None'}
                          </span>
                          <ChevronDown size={16} />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="start" className="card-modal__dropdown-content">
                          <DropdownMenuItem onClick={() => setAccountId(null)}>None</DropdownMenuItem>
                          {accounts.map(a => (
                            <DropdownMenuItem key={a.id} onClick={() => setAccountId(a.id)}>
                              {a.name}
                            </DropdownMenuItem>
                          ))}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  )}

                  {type !== 'Cash' && (
                    <div className="card-modal__field">
                      <label className="card-modal__label">
                        Last 4 digits
                        <span className="card-modal__label-hint">(optional)</span>
                      </label>
                      <Input
                        placeholder="1234"
                        value={lastFour}
                        onChange={(e) => handleLastFourChange(e.target.value)}
                        maxLength={4}
                        inputMode="numeric"
                      />
                    </div>
                  )}

                  <div className="card-modal__field">
                    <label className="card-modal__label">Color</label>
                    <div className="card-modal__color-row">
                      <div
                        className="card-modal__card-preview"
                        style={{ background: color ?? '#9e9e9e' }}
                      />
                      {PRESET_COLORS.map((c) => (
                        <button
                          key={c}
                          type="button"
                          className={cn(
                            'card-modal__color-swatch',
                            color === c && 'card-modal__color-swatch--active',
                          )}
                          style={{ background: c }}
                          onClick={() => setColor(c)}
                          aria-label={c}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="card-modal__field">
                    <label className="card-modal__label">
                      Balance
                      <span className="card-modal__label-hint">(optional)</span>
                    </label>
                    <div className="card-modal__amount-wrapper">
                      <span className="card-modal__amount-prefix">{currencySymbol}</span>
                      <input
                        className="card-modal__amount-input"
                        type="number"
                        min="0"
                        step="0.01"
                        placeholder="0.00"
                        value={value}
                        onChange={(e) => setValue(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="card-modal__field">
                    <label className="card-modal__checkbox-row">
                      <input
                        type="checkbox"
                        checked={isDefault}
                        onChange={(e) => setIsDefault(e.target.checked)}
                      />
                      <span>Set as default card</span>
                    </label>
                  </div>
                </div>
              </div>

              <div className="card-modal__footer">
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
