import { useId } from 'react'
import { Input } from '@/components/ui/Input/Input'

interface NameFieldProps {
  value: string
  onChange: (value: string) => void
  placeholder: string
}

export function NameField({ value, onChange, placeholder }: NameFieldProps) {
  const id = useId()
  return (
    <div className="category-modal__field">
      <label htmlFor={id} className="category-modal__label">Name</label>
      <Input
        id={id}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoFocus
      />
    </div>
  )
}
