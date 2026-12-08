import { useEffect, useId, useRef, useState } from 'react'
import { ChevronRight, Plus, X } from 'lucide-react'
import { PromptInput } from '@/components/ui/PromptInput/PromptInput'
import { SparklesIcon } from '@/components/ui/SparklesIcon/SparklesIcon'
import { AiChatError, streamAiChat, type AiChatMessage } from '@/api/ai'
import './AskAiDrawer.scss'

interface AskAiDrawerProps {
  readonly isOpen: boolean
  readonly onClose: () => void
}

type ExchangeStatus = 'streaming' | 'done' | 'error'

interface Exchange {
  id: number
  question: string
  answer: string
  reasoning: string
  status: ExchangeStatus
  error?: string
  /** Set when the reply stopped early, e.g. at the token limit. */
  note?: string
}

const SUGGESTIONS = [
  'How much did I spend this week?',
  'What were my top categories this month?',
  'How does this month compare to last month?',
]

/** Only completed exchanges go back to the model; failed ones are left out. */
function toHistory(exchanges: Exchange[]): AiChatMessage[] {
  return exchanges
    .filter((e) => e.status === 'done')
    .flatMap((e) => [
      { role: 'user' as const, content: e.question },
      { role: 'assistant' as const, content: e.answer, reasoning: e.reasoning || undefined },
    ])
}

export function AskAiDrawer({ isOpen, onClose }: AskAiDrawerProps) {
  const [value, setValue] = useState('')
  const [exchanges, setExchanges] = useState<Exchange[]>([])
  const abortRef = useRef<AbortController | null>(null)
  const nextIdRef = useRef(1)
  const contentRef = useRef<HTMLDivElement>(null)
  const suggestionsTitleId = useId()

  const isStreaming = exchanges.some((e) => e.status === 'streaming')

  // Stop any reply still streaming when the drawer goes away.
  useEffect(() => () => abortRef.current?.abort(), [])

  // Keep the newest text in view while a reply streams in.
  useEffect(() => {
    const el = contentRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [exchanges])

  const update = (id: number, change: (e: Exchange) => Partial<Exchange>) =>
    setExchanges((prev) => prev.map((e) => (e.id === id ? { ...e, ...change(e) } : e)))

  const ask = async (question: string) => {
    const text = question.trim()
    if (!text || isStreaming) return

    const id = nextIdRef.current++
    const history = toHistory(exchanges)
    setExchanges((prev) => [...prev, { id, question: text, answer: '', reasoning: '', status: 'streaming' }])
    setValue('')

    const controller = new AbortController()
    abortRef.current = controller

    try {
      const { finishReason } = await streamAiChat(
        [...history, { role: 'user', content: text }],
        {
          onReasoning: (chunk) => update(id, (e) => ({ reasoning: e.reasoning + chunk })),
          onAnswer: (chunk) => update(id, (e) => ({ answer: e.answer + chunk })),
        },
        controller.signal,
      )

      if (finishReason === 'sensitive') {
        update(id, () => ({ status: 'error', error: 'The reply was blocked by the AI provider.' }))
      } else {
        update(id, (e) =>
          e.answer.trim()
            ? { status: 'done', note: finishReason === 'length' ? 'Reply cut short.' : undefined }
            : { status: 'error', error: 'No answer came back. Please try again.' },
        )
      }
    } catch (err) {
      if (controller.signal.aborted) return
      const message = err instanceof AiChatError ? err.message : 'Something went wrong. Please try again.'
      update(id, () => ({ status: 'error', error: message }))
    } finally {
      if (abortRef.current === controller) abortRef.current = null
    }
  }

  const handleNewChat = () => {
    abortRef.current?.abort()
    abortRef.current = null
    setExchanges([])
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
          <button className="ask-ai-drawer__icon-btn" onClick={handleNewChat} aria-label="New chat">
            <Plus size={16} />
          </button>
          <button className="ask-ai-drawer__icon-btn" onClick={onClose} aria-label="Close Ask AI">
            <X size={18} />
          </button>
        </div>
      </div>

      <div
        ref={contentRef}
        className={`ask-ai-drawer__content${exchanges.length ? ' ask-ai-drawer__content--chat' : ''}`}
      >
        {exchanges.length === 0 ? (
          <div className="ask-ai-drawer__empty">
            <div className="ask-ai-drawer__intro">
              <SparklesIcon size={36} />
              <h2 className="ask-ai-drawer__empty-title">Financial Insights</h2>
              <p className="ask-ai-drawer__empty-text">
                Get quick answers, uncover patterns, and better understand your account health.
              </p>
            </div>
            <section className="ask-ai-drawer__suggestions" aria-labelledby={suggestionsTitleId}>
              <p id={suggestionsTitleId} className="ask-ai-drawer__suggestions-title">
                Ask AI
              </p>
              <ul className="ask-ai-drawer__suggestion-list">
                {SUGGESTIONS.map((s) => (
                  <li key={s} className="ask-ai-drawer__suggestion-item">
                    <button type="button" className="ask-ai-drawer__suggestion" onClick={() => ask(s)}>
                      <span className="ask-ai-drawer__suggestion-text">{s}</span>
                      <ChevronRight size={16} className="ask-ai-drawer__suggestion-icon" aria-hidden />
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        ) : (
          <ol className="ask-ai-drawer__messages" aria-live="polite">
            {exchanges.map((e) => (
              <li key={e.id} className="ask-ai-drawer__exchange">
                <p className="ask-ai-drawer__message ask-ai-drawer__message--user">{e.question}</p>
                <AssistantReply exchange={e} />
              </li>
            ))}
          </ol>
        )}
      </div>

      <div className="ask-ai-drawer__footer">
        <PromptInput
          value={value}
          onChange={setValue}
          onSubmit={() => ask(value)}
          placeholder="Type your question here..."
          disabled={isStreaming}
        />
      </div>
    </aside>
  )
}

function AssistantReply({ exchange }: { readonly exchange: Exchange }) {
  const { answer, reasoning, status, error, note } = exchange
  const isThinking = status === 'streaming' && !answer

  return (
    <div className="ask-ai-drawer__reply">
      {(isThinking || reasoning) && (
        <details className="ask-ai-drawer__reasoning">
          <summary className={`ask-ai-drawer__reasoning-summary${isThinking ? ' ask-ai-drawer__reasoning-summary--active' : ''}`}>
            {isThinking ? 'Thinking…' : 'Show reasoning'}
          </summary>
          {reasoning && <p className="ask-ai-drawer__reasoning-text">{reasoning}</p>}
        </details>
      )}
      {answer && <p className="ask-ai-drawer__message ask-ai-drawer__message--assistant">{answer}</p>}
      {note && <p className="ask-ai-drawer__note">{note}</p>}
      {status === 'error' && (
        <p className="ask-ai-drawer__message ask-ai-drawer__message--error" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}
