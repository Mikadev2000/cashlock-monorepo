import { AI_CHAT_LIMITS, type AiChatMessage } from '@/api/ai'

export type ExchangeStatus = 'streaming' | 'done' | 'error'

export interface Exchange {
  id: number
  question: string
  answer: string
  reasoning: string
  status: ExchangeStatus
  error?: string
  /** Set when the reply stopped early, e.g. at the token limit. */
  note?: string
}

/**
 * The conversation to send with `question`: the newest completed exchanges (failed ones are left
 * out) within the server's limits, oldest dropped first. Reasoning stays in the browser.
 */
export function buildHistory(exchanges: Exchange[], question: string): AiChatMessage[] {
  const pairs = exchanges
    .filter((e) => e.status === 'done')
    .slice(-AI_CHAT_LIMITS.historyExchanges)
    .map((e) => [
      { role: 'user' as const, content: e.question },
      { role: 'assistant' as const, content: e.answer.slice(0, AI_CHAT_LIMITS.assistantChars) },
    ])

  const size = (messages: AiChatMessage[]) => messages.reduce((sum, m) => sum + m.content.length, 0)
  let total = size(pairs.flat()) + question.length
  while (pairs.length > 0 && total > AI_CHAT_LIMITS.totalChars) {
    total -= size(pairs.shift()!)
  }
  return [...pairs.flat(), { role: 'user', content: question }]
}
