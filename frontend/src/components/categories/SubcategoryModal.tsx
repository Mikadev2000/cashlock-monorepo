import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/DropdownMenu/DropdownMenu'
import { useCategories, useCreateSubcategory, useUpdateSubcategory } from '@/api/reference'
import type { SubcategoryDto } from '@/api/reference'
import { EntityModal } from '@/components/EntityModal/EntityModal'
import { IconFields } from './components/IconFields'
import { NameField } from './components/NameField'
import { useEmojiIcon } from './useEmojiIcon'
import { useCreateOrReuse, useSaveOrEnqueue } from './useSaveOrEnqueue'

interface SubcategoryModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialData?: SubcategoryDto & { categoryId: string }
  defaultCategoryId?: string
  onCreated?: (name: string) => void
}

export function SubcategoryModal({ open, onOpenChange, initialData, defaultCategoryId, onCreated }: SubcategoryModalProps) {
  const isEditing = initialData !== undefined
  const { mutate: mutateCreate, isPending: isCreating } = useCreateSubcategory()
  const { mutate: mutateUpdate, isPending: isUpdating } = useUpdateSubcategory()
  const { data: categories = [] } = useCategories()
  const saveOrEnqueue = useSaveOrEnqueue()
  const createOrReuse = useCreateOrReuse()
  const isPending = isCreating || isUpdating

  const [name, setName] = useState(initialData?.name ?? '')
  const { icon, handleNameChange, handleIconChange, resetIcon } = useEmojiIcon(initialData?.icon ?? '', setName)
  const [categoryId, setCategoryId] = useState<string | null>(initialData?.categoryId ?? defaultCategoryId ?? null)
  const [excludeFromAnalytics, setExcludeFromAnalytics] = useState(initialData?.excludeFromAnalytics ?? false)

  const selectedCategoryName = categories.find((c) => c.id === categoryId)?.name ?? null

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen) { setName(''); resetIcon(); setCategoryId(null); setExcludeFromAnalytics(false) }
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

  function handleSubmit() {
    if (!name.trim() || !categoryId) return
    const resolvedIcon = icon.trim() || null
    if (isEditing) {
      const payload = { id: initialData.id, name: name.trim(), categoryId, icon: resolvedIcon, excludeFromAnalytics }
      const close = () => handleOpenChange(false)
      saveOrEnqueue('Subcategory saved', mutateUpdate, payload, { onQueued: close, onSaved: close })
    } else {
      const trimmedName = name.trim()
      const selectedCategory = categories.find((c) => c.id === categoryId)
      createOrReuse({
        label: 'Subcategory saved',
        name: trimmedName,
        existingName: selectedCategory?.subcategories
          .find((s) => s.name.toLowerCase() === trimmedName.toLowerCase())?.name,
        mutate: mutateCreate,
        payload: { name: trimmedName, categoryId, icon: resolvedIcon, excludeFromAnalytics },
        queryKey: ['categories'],
        onDone: (created) => { onCreated?.(created); handleOpenChange(false) },
      })
    }
  }

  const isSubmitDisabled = !name.trim() || !categoryId || isPending

  return (
    <EntityModal
      open={open}
      onOpenChange={handleOpenChange}
      title={isEditing ? 'Edit Subcategory' : 'Add Subcategory'}
      onSubmit={handleSubmit}
      isPending={isPending}
      submitDisabled={isSubmitDisabled}
    >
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

      <NameField placeholder="e.g. Coffee" value={name} onChange={handleNameChange} />

      <IconFields
        icon={icon}
        onIconChange={handleIconChange}
        excludeFromAnalytics={excludeFromAnalytics}
        onExcludeChange={setExcludeFromAnalytics}
      />
    </EntityModal>
  )
}
