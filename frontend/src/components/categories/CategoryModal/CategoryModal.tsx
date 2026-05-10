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
import { useQueryClient } from '@tanstack/react-query'
import { useCategories, useCreateCategory, useUpdateCategory } from '@/api/reference'
import { useServerStatus } from '@/context/ServerStatusContext'
import { suggestEmoji } from '@/lib/emojiSuggestions'
import type { CategoryDto } from '@/api/reference'
import '../CategoryModal.scss'

interface CategoryModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialData?: CategoryDto
  onCreated?: (name: string) => void
}

export function CategoryModal({ open, onOpenChange, initialData, onCreated }: CategoryModalProps) {
  const isEditing = initialData !== undefined
  const queryClient = useQueryClient()
  const { mutate: mutateCreate, isPending: isCreating } = useCreateCategory()
  const { mutate: mutateUpdate, isPending: isUpdating } = useUpdateCategory()
  const { data: categories = [] } = useCategories()
  const { serverStatus, enqueue } = useServerStatus()
  const isPending = isCreating || isUpdating

  const [name, setName] = useState(initialData?.name ?? '')
  const [icon, setIcon] = useState(initialData?.icon ?? '')
  const [iconAutoSuggested, setIconAutoSuggested] = useState(false)
  const [excludeFromAnalytics, setExcludeFromAnalytics] = useState(initialData?.excludeFromAnalytics ?? false)

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen) {
      setName('')
      setIcon('')
      setIconAutoSuggested(false)
      setExcludeFromAnalytics(false)
    }
    onOpenChange(nextOpen)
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
    if (!name.trim()) return
    const resolvedIcon = icon.trim() || null
    if (isEditing) {
      const payload = { id: initialData.id, name: name.trim(), icon: resolvedIcon, color: initialData.color, excludeFromAnalytics }
      if (serverStatus !== 'up') {
        enqueue('Category saved', () => new Promise<void>((resolve, reject) =>
          mutateUpdate(payload, { onSuccess: () => resolve(), onError: reject })
        ))
        handleOpenChange(false)
        return
      }
      mutateUpdate(payload, { onSuccess: () => handleOpenChange(false) })
    } else {
      const trimmedName = name.trim()
      const existing = categories.find((c) => c.name.toLowerCase() === trimmedName.toLowerCase())
      if (existing) {
        onCreated?.(existing.name)
        handleOpenChange(false)
        return
      }
      const payload = { name: trimmedName, icon: resolvedIcon, color: null as null, excludeFromAnalytics }
      if (serverStatus !== 'up') {
        enqueue('Category saved', () => new Promise<void>((resolve, reject) =>
          mutateCreate(payload, { onSuccess: () => resolve(), onError: reject })
        ))
        onCreated?.(trimmedName)
        handleOpenChange(false)
        return
      }
      mutateCreate(payload, { onSuccess: async () => { await queryClient.invalidateQueries({ queryKey: ['categories'] }); onCreated?.(trimmedName); handleOpenChange(false) } })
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
