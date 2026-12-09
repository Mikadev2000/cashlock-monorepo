import { supabase } from '@/lib/supabase'

export type AiRole = 'user' | 'assistant'

export interface AiChatMessage {
  role: AiRole
  content: string
}

/**
 * What `/api/v1/ai/chat` accepts; the server refuses anything bigger (keep in step with `AiChatDto.kt`).
 * Reasoning is never sent back.
 */
export const AI_CHAT_LIMITS = {
  /** Earlier question-and-answer pairs sent with a new question. */
  historyExchanges: 5,
  assistantChars: 8_000,
  totalChars: 24_000,
} as const

export interface AiStreamHandlers {
  onReasoning?: (text: string) => void
  onAnswer?: (text: string) => void
}

export interface AiStreamResult {
  finishReason: string
}

/** Raised for a failed reply; `message` is safe to show to the user. */
export class AiChatError extends Error {
  readonly status?: number

  constructor(message: string, status?: number) {
    super(message)
    this.name = 'AiChatError'
    this.status = status
  }
}

export interface SseEvent {
  event: string
  data: string
}

/**
 * Splits a server-sent events buffer into complete events. Returns the events and the
 * unfinished tail to keep for the next chunk.
 */
export function parseSseEvents(buffer: string): { events: SseEvent[]; rest: string } {
  const normalised = buffer.replace(/\r\n?/g, '\n')
  const blocks = normalised.split('\n\n')
  const rest = blocks.pop() ?? ''
  const events: SseEvent[] = []

  for (const block of blocks) {
    let event = 'message'
    const data: string[] = []
    for (const line of block.split('\n')) {
      if (line.startsWith('event:')) event = line.slice(6).trim()
      else if (line.startsWith('data:')) data.push(line.slice(5).replace(/^ /, ''))
    }
    if (data.length > 0) events.push({ event, data: data.join('\n') })
  }
  return { events, rest }
}

function statusMessage(status: number): string {
  if (status === 409) return 'A reply is still finishing. Please try again in a moment.'
  if (status === 429) return "You've reached the Ask AI limit for now. Please try again later."
  if (status === 503) return 'The AI assistant is unavailable right now. Please try again in a moment.'
  return 'Something went wrong. Please try again.'
}

/** POSTs the conversation and returns the response body, or throws if the server refused it. */
async function openChatStream(
  messages: AiChatMessage[],
  signal?: AbortSignal,
): Promise<ReadableStream<Uint8Array<ArrayBuffer>>> {
  const { data } = await supabase.auth.getSession()
  const token = data.session?.access_token

  const response = await fetch(`${import.meta.env.VITE_API_URL ?? ''}/api/v1/ai/chat`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'text/event-stream',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ messages }),
    signal,
  })

  if (!response.ok || !response.body) {
    throw new AiChatError(statusMessage(response.status), response.status)
  }
  return response.body
}

/** Handles one event. Returns the result once the reply has finished; throws on an `error` event. */
function handleEvent({ event, data }: SseEvent, handlers: AiStreamHandlers): AiStreamResult | undefined {
  const body = JSON.parse(data) as { text?: string; finishReason?: string; message?: string }
  switch (event) {
    case 'reasoning':
      if (body.text) handlers.onReasoning?.(body.text)
      return undefined
    case 'answer':
      if (body.text) handlers.onAnswer?.(body.text)
      return undefined
    case 'done':
      return { finishReason: body.finishReason ?? 'stop' }
    case 'error':
      throw new AiChatError(body.message ?? statusMessage(500))
    default:
      return undefined
  }
}

/**
 * Sends the conversation to `/api/v1/ai/chat` and streams the reply.
 * Uses fetch rather than axios or EventSource: it is a POST with an Authorization header
 * whose body arrives as a stream.
 */
export async function streamAiChat(
  messages: AiChatMessage[],
  handlers: AiStreamHandlers,
  signal?: AbortSignal,
): Promise<AiStreamResult> {
  const stream = await openChatStream(messages, signal)
  const reader = stream.pipeThrough(new TextDecoderStream()).getReader()
  let buffer = ''

  for (;;) {
    const { value, done } = await reader.read()
    if (done) break

    const { events, rest } = parseSseEvents(buffer + value)
    buffer = rest

    for (const event of events) {
      const result = handleEvent(event, handlers)
      if (result) return result
    }
  }

  throw new AiChatError('The reply was cut off. Please try again.')
}
