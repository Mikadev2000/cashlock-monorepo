import { useState } from 'react'
import { Plus, X } from 'lucide-react'
import { PromptInput } from '@/components/ui/PromptInput/PromptInput'
import { SparklesIcon } from '@/components/ui/SparklesIcon/SparklesIcon'
import './AskAiDrawer.scss'

interface AskAiDrawerProps {
  isOpen: boolean
  onClose: () => void
}

export function AskAiDrawer({ isOpen, onClose }: AskAiDrawerProps) {
  const [value, setValue] = useState('')

  const handleSubmit = () => {
    setValue('')
  }

  return (
    <aside
      className={`ask-ai-drawer${isOpen ? ' ask-ai-drawer--open' : ''}`}
      aria-hidden={!isOpen}
      inert={!isOpen}
    >
      <div className="ask-ai-drawer__header">
        <span className="ask-ai-drawer__title">
          <SparklesIcon size={18} />
          Ask AI
        </span>
        <div className="ask-ai-drawer__header-actions">
          <button className="ask-ai-drawer__icon-btn" aria-label="New chat">
            <Plus size={16} />
          </button>
          <button className="ask-ai-drawer__icon-btn" onClick={onClose} aria-label="Close Ask AI">
            <X size={18} />
          </button>
        </div>
      </div>

      <div className="ask-ai-drawer__content">
        <div className="ask-ai-drawer__empty">
          <SparklesIcon size={36} />
          <h2 className="ask-ai-drawer__empty-title">Financial Insights</h2>
          <p className="ask-ai-drawer__empty-text">
            Get quick answers, uncover patterns, and better understand your account health.
          </p>
        </div>
      </div>

      <div className="ask-ai-drawer__footer">
        <PromptInput
          value={value}
          onChange={setValue}
          onSubmit={handleSubmit}
          placeholder="Type your question here"
        />
      </div>
    </aside>
  )
}
