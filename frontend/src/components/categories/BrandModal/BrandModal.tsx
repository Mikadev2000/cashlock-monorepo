import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Input } from '@/components/ui/Input/Input'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/DropdownMenu/DropdownMenu'
import { useQueryClient } from '@tanstack/react-query'
import { useCategories, useBrands, useCreateBrand, useUpdateBrand } from '@/api/reference'
import type { BrandDto } from '@/api/reference'
import { EntityModal } from '../EntityModal'
import { useSaveOrEnqueue } from '../useSaveOrEnqueue'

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
  const saveOrEnqueue = useSaveOrEnqueue()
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
      const close = () => handleOpenChange(false)
      saveOrEnqueue('Brand saved', mutateUpdate, payload, { onQueued: close, onSaved: close })
    } else {
      const trimmedName = name.trim()
      const existing = brands.find((b) => b.name.toLowerCase() === trimmedName.toLowerCase())
      if (existing) {
        onCreated?.(existing.name)
        handleOpenChange(false)
        return
      }
      const payload = { name: trimmedName, categoryId, logo: null as null, color: null as null }
      const finish = () => {
        onCreated?.(trimmedName)
        handleOpenChange(false)
      }
      saveOrEnqueue('Brand saved', mutateCreate, payload, {
        onQueued: finish,
        onSaved: async () => {
          await queryClient.invalidateQueries({ queryKey: ['brands'] })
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
      title={isEditing ? 'Edit Brand' : 'Add Brand'}
      onSubmit={handleSubmit}
      isPending={isPending}
      submitDisabled={isSubmitDisabled}
    >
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
    </EntityModal>
  )
}
