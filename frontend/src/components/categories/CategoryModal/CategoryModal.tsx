import { useState } from 'react'
import { Input } from '@/components/ui/Input/Input'
import { useQueryClient } from '@tanstack/react-query'
import { useCategories, useCreateCategory, useUpdateCategory } from '@/api/reference'
import type { CategoryDto } from '@/api/reference'
import { EntityModal } from '../EntityModal'
import { IconFields } from '../IconFields'
import { useEmojiIcon } from '../useEmojiIcon'
import { useSaveOrEnqueue } from '../useSaveOrEnqueue'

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
  const saveOrEnqueue = useSaveOrEnqueue()
  const isPending = isCreating || isUpdating

  const [name, setName] = useState(initialData?.name ?? '')
  const { icon, handleNameChange, handleIconChange, resetIcon } = useEmojiIcon(initialData?.icon ?? '', setName)
  const [excludeFromAnalytics, setExcludeFromAnalytics] = useState(initialData?.excludeFromAnalytics ?? false)

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen) {
      setName('')
      resetIcon()
      setExcludeFromAnalytics(false)
    }
    onOpenChange(nextOpen)
  }

  function handleSubmit() {
    if (!name.trim()) return
    const resolvedIcon = icon.trim() || null
    if (isEditing) {
      const payload = { id: initialData.id, name: name.trim(), icon: resolvedIcon, color: initialData.color, excludeFromAnalytics }
      const close = () => handleOpenChange(false)
      saveOrEnqueue('Category saved', mutateUpdate, payload, { onQueued: close, onSaved: close })
    } else {
      const trimmedName = name.trim()
      const existing = categories.find((c) => c.name.toLowerCase() === trimmedName.toLowerCase())
      if (existing) {
        onCreated?.(existing.name)
        handleOpenChange(false)
        return
      }
      const payload = { name: trimmedName, icon: resolvedIcon, color: null as null, excludeFromAnalytics }
      const finish = () => {
        onCreated?.(trimmedName)
        handleOpenChange(false)
      }
      saveOrEnqueue('Category saved', mutateCreate, payload, {
        onQueued: finish,
        onSaved: async () => {
          await queryClient.invalidateQueries({ queryKey: ['categories'] })
          finish()
        },
      })
    }
  }

  const isSubmitDisabled = !name.trim() || isPending

  return (
    <EntityModal
      open={open}
      onOpenChange={handleOpenChange}
      title={isEditing ? 'Edit Category' : 'Add Category'}
      onSubmit={handleSubmit}
      isPending={isPending}
      submitDisabled={isSubmitDisabled}
    >
      <div className="category-modal__field">
        <label className="category-modal__label">Name</label>
        <Input
          placeholder="e.g. Food & Drink"
          value={name}
          onChange={(e) => handleNameChange(e.target.value)}
          autoFocus
        />
      </div>

      <IconFields
        icon={icon}
        onIconChange={handleIconChange}
        excludeFromAnalytics={excludeFromAnalytics}
        onExcludeChange={setExcludeFromAnalytics}
      />
    </EntityModal>
  )
}
