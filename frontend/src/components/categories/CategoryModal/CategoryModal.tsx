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
import { useCreateCategory, useUpdateCategory } from '@/api/reference'
import { useServerStatus } from '@/context/ServerStatusContext'
import type { CategoryDto } from '@/api/reference'
import '../CategoryModal.scss'

interface CategoryModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialData?: CategoryDto
}

export function CategoryModal({ open, onOpenChange, initialData }: CategoryModalProps) {
  const isEditing = initialData !== undefined
  const { mutate: mutateCreate, isPending: isCreating } = useCreateCategory()
  const { mutate: mutateUpdate, isPending: isUpdating } = useUpdateCategory()
  const { serverStatus, enqueue } = useServerStatus()
  const isPending = isCreating || isUpdating

  const [name, setName] = useState(initialData?.name ?? '')

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen) setName('')
    onOpenChange(nextOpen)
  }

  function handleSubmit() {
    if (!name.trim()) return
    if (isEditing) {
      const payload = { id: initialData.id, name: name.trim(), icon: initialData.icon, color: initialData.color }
      if (serverStatus !== 'up') {
        enqueue('Category saved', () => new Promise<void>((resolve, reject) =>
          mutateUpdate(payload, { onSuccess: () => resolve(), onError: reject })
        ))
        handleOpenChange(false)
        return
      }
      mutateUpdate(payload, { onSuccess: () => handleOpenChange(false) })
    } else {
      const payload = { name: name.trim(), icon: null as null, color: null as null }
      if (serverStatus !== 'up') {
        enqueue('Category saved', () => new Promise<void>((resolve, reject) =>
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
        <div className="category-modal__overlay">
          <DialogPopup className="category-modal__popup">
            <div className="category-modal">
              <div className="category-modal__header">
                <DialogTitle className="category-modal__title">
                  {isEditing ? 'Edit Category' : 'Add Category'}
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
                      placeholder="e.g. Food & Drink"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      autoFocus
                    />
                  </div>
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
