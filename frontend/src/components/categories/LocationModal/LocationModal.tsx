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
import { useCreateLocation, useUpdateLocation } from '@/api/reference'
import { useServerStatus } from '@/context/ServerStatusContext'
import type { LocationDto } from '@/api/reference'
import '../CategoryModal.scss'

interface LocationModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialData?: LocationDto
}

export function LocationModal({ open, onOpenChange, initialData }: LocationModalProps) {
  const isEditing = initialData !== undefined
  const { mutate: mutateCreate, isPending: isCreating } = useCreateLocation()
  const { mutate: mutateUpdate, isPending: isUpdating } = useUpdateLocation()
  const { serverStatus, enqueue } = useServerStatus()
  const isPending = isCreating || isUpdating

  const [name, setName] = useState(initialData?.name ?? '')
  const [address, setAddress] = useState(initialData?.address ?? '')

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen) { setName(''); setAddress('') }
    onOpenChange(nextOpen)
  }

  function handleSubmit() {
    if (!name.trim()) return
    const payload = { name: name.trim(), address: address.trim() || null }
    if (isEditing) {
      const full = { id: initialData.id, ...payload }
      if (serverStatus !== 'up') {
        enqueue('Location saved', () => new Promise<void>((resolve, reject) =>
          mutateUpdate(full, { onSuccess: () => resolve(), onError: reject })
        ))
        handleOpenChange(false)
        return
      }
      mutateUpdate(full, { onSuccess: () => handleOpenChange(false) })
    } else {
      if (serverStatus !== 'up') {
        enqueue('Location saved', () => new Promise<void>((resolve, reject) =>
          mutateCreate(payload, { onSuccess: () => resolve(), onError: reject })
        ))
        handleOpenChange(false)
        return
      }
      mutateCreate(payload, { onSuccess: () => handleOpenChange(false) })
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogPortal>
        <DialogBackdrop />
        <div className="category-modal__overlay">
          <DialogPopup className="category-modal__popup">
            <div className="category-modal">
              <div className="category-modal__header">
                <DialogTitle className="category-modal__title">
                  {isEditing ? 'Edit Location' : 'Add Location'}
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
                    <label className="category-modal__label">Name</label>
                    <Input
                      placeholder="e.g. Westfield Shopping Centre"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      autoFocus
                    />
                  </div>
                  <div className="category-modal__field">
                    <label className="category-modal__label">
                      Address
                      <span className="category-modal__label-hint">(optional)</span>
                    </label>
                    <Input
                      placeholder="e.g. Ariel Way, London W12 7GF"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                    />
                  </div>
                </div>
              </div>

              <div className="category-modal__footer">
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
