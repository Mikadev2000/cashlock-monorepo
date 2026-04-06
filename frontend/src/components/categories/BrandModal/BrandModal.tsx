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
import { useCreateBrand, useUpdateBrand } from '@/api/reference'
import type { BrandDto } from '@/api/reference'
import '../CategoryModal.scss'

interface BrandModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialData?: BrandDto
}

export function BrandModal({ open, onOpenChange, initialData }: BrandModalProps) {
  const isEditing = initialData !== undefined
  const { mutate: mutateCreate, isPending: isCreating } = useCreateBrand()
  const { mutate: mutateUpdate, isPending: isUpdating } = useUpdateBrand()
  const isPending = isCreating || isUpdating

  const [name, setName] = useState('')

  function resetForm() {
    setName('')
  }

  function handleOpenChange(nextOpen: boolean) {
    if (nextOpen && initialData) {
      setName(initialData.name)
    } else if (!nextOpen) {
      resetForm()
    }
    onOpenChange(nextOpen)
  }

  function handleSubmit() {
    if (!name.trim()) return
    if (isEditing) {
      mutateUpdate(
        { id: initialData.id, name: name.trim(), categoryId: initialData.categoryId, logo: initialData.logo, color: initialData.color },
        { onSuccess: () => { resetForm(); onOpenChange(false) } },
      )
    } else {
      mutateCreate(
        { name: name.trim(), categoryId: null, logo: null, color: null },
        { onSuccess: () => { resetForm(); onOpenChange(false) } },
      )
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
                  {isEditing ? 'Edit Brand' : 'Add Brand'}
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
                      placeholder="e.g. Tesco"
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
                  {isPending ? 'Saving...' : isEditing ? 'Save Changes' : 'Add Brand'}
                </Button>
              </div>
            </div>
          </DialogPopup>
        </div>
      </DialogPortal>
    </Dialog>
  )
}
