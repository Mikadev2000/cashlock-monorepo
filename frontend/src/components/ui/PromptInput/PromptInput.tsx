import { ArrowRight } from 'lucide-react'
import './PromptInput.scss'

interface PromptInputProps {
  value: string
  onChange: (value: string) => void
  onSubmit: () => void
  placeholder?: string
  disabled?: boolean
}

export function PromptInput({ value, onChange, onSubmit, placeholder, disabled = false }: PromptInputProps) {
  const isSendDisabled = disabled || !value.trim()

  return (
    <div className="prompt-input">
      <textarea
        className="prompt-input__textarea"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        rows={3}
      />
      <button
        type="button"
        className="prompt-input__send-btn"
        onClick={onSubmit}
        disabled={isSendDisabled}
        aria-label="Send"
      >
        <ArrowRight size={16} />
      </button>
    </div>
  )
}
