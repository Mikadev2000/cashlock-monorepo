import { useState } from 'react'
import { Input } from '@/components/ui/Input/Input'
import { useQueryClient } from '@tanstack/react-query'
import { useLocations, useCreateLocation, useUpdateLocation } from '@/api/reference'
import type { LocationDto } from '@/api/reference'
import { EntityModal } from '../EntityModal'
import { useSaveOrEnqueue } from '../useSaveOrEnqueue'

interface LocationModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialData?: LocationDto
  onCreated?: (name: string) => void
}

export function LocationModal({ open, onOpenChange, initialData, onCreated }: LocationModalProps) {
  const isEditing = initialData !== undefined
  const queryClient = useQueryClient()
  const { mutate: mutateCreate, isPending: isCreating } = useCreateLocation()
  const { mutate: mutateUpdate, isPending: isUpdating } = useUpdateLocation()
  const { data: locations = [] } = useLocations()
  const saveOrEnqueue = useSaveOrEnqueue()
  const isPending = isCreating || isUpdating

  const [name, setName] = useState(initialData?.name ?? '')
  const [address, setAddress] = useState(initialData?.address ?? '')

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen) { setName(''); setAddress('') }
    onOpenChange(nextOpen)
  }

  function handleSubmit() {
    if (!name.trim()) return
    const trimmedName = name.trim()
    const payload = { name: trimmedName, address: address.trim() || null }
    if (isEditing) {
      const full = { id: initialData.id, ...payload }
      const close = () => handleOpenChange(false)
      saveOrEnqueue('Location saved', mutateUpdate, full, { onQueued: close, onSaved: close })
    } else {
      const existing = locations.find((l) => l.name.toLowerCase() === trimmedName.toLowerCase())
      if (existing) {
        onCreated?.(existing.name)
        handleOpenChange(false)
        return
      }
      const finish = () => {
        onCreated?.(trimmedName)
        handleOpenChange(false)
      }
      saveOrEnqueue('Location saved', mutateCreate, payload, {
        onQueued: finish,
        onSaved: async () => {
          await queryClient.invalidateQueries({ queryKey: ['locations'] })
          finish()
        },
      })
    }
  }

  return (
    <EntityModal
      open={open}
      onOpenChange={handleOpenChange}
      title={isEditing ? 'Edit Location' : 'Add Location'}
      onSubmit={handleSubmit}
      isPending={isPending}
      submitDisabled={!name.trim() || isPending}
    >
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
    </EntityModal>
  )
}
