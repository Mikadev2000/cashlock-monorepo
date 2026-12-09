import { useState } from 'react'
import { Input } from '@/components/ui/Input/Input'
import { useLocations, useCreateLocation, useUpdateLocation } from '@/api/reference'
import type { LocationDto } from '@/api/reference'
import { EntityModal } from '@/components/EntityModal/EntityModal'
import { NameField } from './components/NameField'
import { useCreateOrReuse, useSaveOrEnqueue } from './useSaveOrEnqueue'

interface LocationModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialData?: LocationDto
  onCreated?: (name: string) => void
}

export function LocationModal({ open, onOpenChange, initialData, onCreated }: LocationModalProps) {
  const isEditing = initialData !== undefined
  const { mutate: mutateCreate, isPending: isCreating } = useCreateLocation()
  const { mutate: mutateUpdate, isPending: isUpdating } = useUpdateLocation()
  const { data: locations = [] } = useLocations()
  const saveOrEnqueue = useSaveOrEnqueue()
  const createOrReuse = useCreateOrReuse()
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
      createOrReuse({
        label: 'Location saved',
        name: trimmedName,
        existingName: locations.find((l) => l.name.toLowerCase() === trimmedName.toLowerCase())?.name,
        mutate: mutateCreate,
        payload,
        queryKey: ['locations'],
        onDone: (created) => { onCreated?.(created); handleOpenChange(false) },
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
      <NameField placeholder="e.g. Westfield Shopping Centre" value={name} onChange={setName} />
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
