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
import { useCategories, useCreateSubcategory, useUpdateSubcategory } from '@/api/reference'
import { useServerStatus } from '@/context/ServerStatusContext'
import { suggestEmoji } from '@/lib/emojiSuggestions'
import type { SubcategoryDto } from '@/api/reference'
import '../CategoryModal.scss'

interface SubcategoryModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialData?: SubcategoryDto & { categoryId: string }
  defaultCategoryId?: string
  onCreated?: (name: string) => void
}

export function SubcategoryModal({ open, onOpenChange, initialData, defaultCategoryId, onCreated }: SubcategoryModalProps) {
  const isEditing = initialData !== undefined
  const queryClient = useQueryClient()
  const { mutate: mutateCreate, isPending: isCreating } = useCreateSubcategory()
  const { mutate: mutateUpdate, isPending: isUpdating } = useUpdateSubcategory()
  const { data: categories = [] } = useCategories()
  const { serverStatus, enqueue } = useServerStatus()
  const isPending = isCreating || isUpdating

  const [name, setName] = useState(initialData?.name ?? '')
  const [icon, setIcon] = useState(initialData?.icon ?? '')
  const [iconAutoSuggested, setIconAutoSuggested] = useState(false)
  const [categoryId, setCategoryId] = useState<string | null>(initialData?.categoryId ?? defaultCategoryId ?? null)
  const [excludeFromAnalytics, setExcludeFromAnalytics] = useState(initialData?.excludeFromAnalytics ?? false)

  const selectedCategoryName = categories.find((c) => c.id === categoryId)?.name ?? null

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen) { setName(''); setIcon(''); setIconAutoSuggested(false); setCategoryId(null); setExcludeFromAnalytics(false) }
    onOpenChange(nextOpen)
  }

  function handleCategorySelect(catName: string | null) {
    if (catName === null) {
      setCategoryId(null)
    } else {
      const cat = categories.find((c) => c.name === catName)
      setCategoryId(cat?.id ?? null)
    }
  }

  function handleNameChange(value: string) {
    setName(value)
    if (!icon.trim() || iconAutoSuggested) {
      const suggested = suggestEmoji(value)
      if (suggested) {
        setIcon(suggested)
        setIconAutoSuggested(true)
      }
    }
  }

  function handleIconChange(raw: string) {
    const segments = [...new Intl.Segmenter().segment(raw)]
    const first = segments[0]?.segment ?? ''
    if (!first || /(\p{Extended_Pictographic}|\p{Regional_Indicator})/u.test(first)) {
      setIcon(first)
      setIconAutoSuggested(false)
    }
  }

  function handleSubmit() {
    if (!name.trim() || !categoryId) return
    const resolvedIcon = icon.trim() || null
    if (isEditing) {
      const payload = { id: initialData.id, name: name.trim(), categoryId, icon: resolvedIcon, excludeFromAnalytics }
      if (serverStatus !== 'up') {
        enqueue('Subcategory saved', () => new Promise<void>((resolve, reject) =>
          mutateUpdate(payload, { onSuccess: () => resolve(), onError: reject })
        ))
        handleOpenChange(false)
        return
      }
      mutateUpdate(payload, { onSuccess: () => handleOpenChange(false) })
    } else {
      const trimmedName = name.trim()
      const selectedCategory = categories.find((c) => c.id === categoryId)
      const existing = selectedCategory?.subcategories.find((s) => s.name.toLowerCase() === trimmedName.toLowerCase())
      if (existing) {
        onCreated?.(existing.name)
        handleOpenChange(false)
        return
      }
      const payload = { name: trimmedName, categoryId, icon: resolvedIcon, excludeFromAnalytics }
      if (serverStatus !== 'up') {
        enqueue('Subcategory saved', () => new Promise<void>((resolve, reject) =>
          mutateCreate(payload, { onSuccess: () => resolve(), onError: reject })
        ))
        onCreated?.(trimmedName)
        handleOpenChange(false)
        return
      }
      mutateCreate(payload, { onSuccess: async () => { await queryClient.invalidateQueries({ queryKey: ['categories'] }); onCreated?.(trimmedName); handleOpenChange(false) } })
    }
  }

  const isSubmitDisabled = !name.trim() || !categoryId || isPending

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogPortal>
        <DialogBackdrop />
        <div className="category-modal__overlay">
          <DialogPopup className="category-modal__popup">
            <div className="category-modal">
              <div className="category-modal__header">
                <DialogTitle className="category-modal__title">
                  {isEditing ? 'Edit Subcategory' : 'Add Subcategory'}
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
                        {selectedCategoryName && (
                          <DropdownMenuItem onClick={() => handleCategorySelect(null)}>None</DropdownMenuItem>
                        )}
                        {categories.map((cat) => (
                          <DropdownMenuItem key={cat.id} onClick={() => handleCategorySelect(cat.name)}>
                            {cat.icon && <span className="category-modal__dropdown-icon">{cat.icon}</span>}
                            {cat.name}
                          </DropdownMenuItem>
                        ))}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>

                  <div className="category-modal__field">
                    <label className="category-modal__label">Name</label>
                    <Input
                      placeholder="e.g. Coffee"
                      value={name}
                      onChange={(e) => handleNameChange(e.target.value)}
                      autoFocus
                    />
                  </div>

                  <div className="category-modal__field">
                    <label className="category-modal__label">Icon</label>
                    <input
                      className="category-modal__emoji-solo-input"
                      value={icon}
                      onChange={(e) => handleIconChange(e.target.value)}
                      placeholder="?"
                    />
                  </div>

                  <label className="category-modal__checkbox-row">
                    <input
                      type="checkbox"
                      className="category-modal__checkbox"
                      checked={excludeFromAnalytics}
                      onChange={(e) => setExcludeFromAnalytics(e.target.checked)}
                    />
                    <span className="category-modal__checkbox-text">Exclude from analytics</span>
                  </label>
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
