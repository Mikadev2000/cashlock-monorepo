import { useState } from 'react'
import { useCategories, useCreateCategory, useUpdateCategory } from '@/api/reference'
import type { CategoryDto } from '@/api/reference'
import { EntityModal } from '@/components/EntityModal/EntityModal'
import { IconFields } from './components/IconFields'
import { NameField } from './components/NameField'
import { useEmojiIcon } from './useEmojiIcon'
import { useCreateOrReuse, useSaveOrEnqueue } from './useSaveOrEnqueue'

interface CategoryModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialData?: CategoryDto
  onCreated?: (name: string) => void
}

export function CategoryModal({ open, onOpenChange, initialData, onCreated }: CategoryModalProps) {
  const isEditing = initialData !== undefined
  const { mutate: mutateCreate, isPending: isCreating } = useCreateCategory()
  const { mutate: mutateUpdate, isPending: isUpdating } = useUpdateCategory()
  const { data: categories = [] } = useCategories()
  const saveOrEnqueue = useSaveOrEnqueue()
  const createOrReuse = useCreateOrReuse()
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
      createOrReuse({
        label: 'Category saved',
        name: trimmedName,
        existingName: categories.find((c) => c.name.toLowerCase() === trimmedName.toLowerCase())?.name,
        mutate: mutateCreate,
        payload: { name: trimmedName, icon: resolvedIcon, color: null as null, excludeFromAnalytics },
        queryKey: ['categories'],
        onDone: (created) => { onCreated?.(created); handleOpenChange(false) },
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
      <NameField placeholder="e.g. Food & Drink" value={name} onChange={handleNameChange} />

      <IconFields
        icon={icon}
        onIconChange={handleIconChange}
        excludeFromAnalytics={excludeFromAnalytics}
        onExcludeChange={setExcludeFromAnalytics}
      />
    </EntityModal>
  )
}
