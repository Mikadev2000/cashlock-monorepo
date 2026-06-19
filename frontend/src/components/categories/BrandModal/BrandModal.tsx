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
import { useQueryClient } from '@tanstack/react-query'
import { useCategories, useBrands, useCreateBrand, useUpdateBrand } from '@/api/reference'
import { useServerStatus } from '@/context/ServerStatusContext'
import type { BrandDto } from '@/api/reference'
import '../CategoryModal.scss'

interface BrandModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialData?: BrandDto
  defaultCategoryId?: string
  onCreated?: (name: string) => void
}

export function BrandModal({ open, onOpenChange, initialData, defaultCategoryId, onCreated }: BrandModalProps) {
  const isEditing = initialData !== undefined
  const queryClient = useQueryClient()
  const { mutate: mutateCreate, isPending: isCreating } = useCreateBrand()
  const { mutate: mutateUpdate, isPending: isUpdating } = useUpdateBrand()
  const { data: categories = [] } = useCategories()
  const { data: brands = [] } = useBrands()
  const { serverStatus, enqueue } = useServerStatus()
  const isPending = isCreating || isUpdating

  const [name, setName] = useState(initialData?.name ?? '')
  const [categoryId, setCategoryId] = useState<string | null>(initialData?.categoryId ?? defaultCategoryId ?? null)

  const selectedCategoryName = categories.find((c) => c.id === categoryId)?.name ?? null

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen) { setName(''); setCategoryId(defaultCategoryId ?? null) }
    onOpenChange(nextOpen)
  }

  function handleSubmit() {
    if (!name.trim()) return
    if (isEditing) {
      const payload = { id: initialData.id, name: name.trim(), categoryId, logo: initialData.logo, color: initialData.color }
      if (serverStatus !== 'up') {
        enqueue('Brand saved', () => new Promise<void>((resolve, reject) =>
          mutateUpdate(payload, { onSuccess: () => resolve(), onError: reject })
        ))
        handleOpenChange(false)
        return
      }
      mutateUpdate(payload, { onSuccess: () => handleOpenChange(false) })
    } else {
      const trimmedName = name.trim()
      const existing = brands.find((b) => b.name.toLowerCase() === trimmedName.toLowerCase())
      if (existing) {
        onCreated?.(existing.name)
        handleOpenChange(false)
        return
      }
      const payload = { name: trimmedName, categoryId, logo: null as null, color: null as null }
      if (serverStatus !== 'up') {
        enqueue('Brand saved', () => new Promise<void>((resolve, reject) =>
          mutateCreate(payload, { onSuccess: () => resolve(), onError: reject })
        ))
        onCreated?.(trimmedName)
        handleOpenChange(false)
        return
      }
      mutateCreate(payload, { onSuccess: async () => { await queryClient.invalidateQueries({ queryKey: ['brands'] }); onCreated?.(trimmedName); handleOpenChange(false) } })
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
                  <div className="category-modal__field">
                    <label className="category-modal__label">
                      Category
                      <span className="category-modal__label-hint">(optional)</span>
                    </label>
                    <DropdownMenu>
                      <DropdownMenuTrigger
                        className={cn(
                          'category-modal__select-trigger',
                          !selectedCategoryName && 'category-modal__select-trigger--placeholder',
                        )}
                      >
                        <span>{selectedCategoryName ?? 'None'}</span>
                        <ChevronDown size={16} />
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="start" className="category-modal__dropdown-content">
                        <DropdownMenuItem onClick={() => setCategoryId(null)}>None</DropdownMenuItem>
                        {categories.map((cat) => (
                          <DropdownMenuItem key={cat.id} onClick={() => setCategoryId(cat.id)}>
                            {cat.name}
                          </DropdownMenuItem>
                        ))}
                      </DropdownMenuContent>
                    </DropdownMenu>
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
