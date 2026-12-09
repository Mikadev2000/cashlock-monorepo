import { afterEach, describe, expect, it, vi } from 'vitest'
import { AiChatError, parseSseEvents, streamAiChat } from './ai'

vi.mock('@/lib/supabase', () => ({
  supabase: {
    auth: { getSession: () => Promise.resolve({ data: { session: { access_token: 'token' } } }) },
  },
}))

/** Stubs fetch with a response whose body streams [chunks]. */
function stubFetch(chunks: string[], status = 200) {
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      const encoder = new TextEncoder()
      for (const chunk of chunks) controller.enqueue(encoder.encode(chunk))
      controller.close()
    },
  })
  const fetchMock = vi.fn().mockResolvedValue(new Response(body, { status }))
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

const question = [{ role: 'user' as const, content: 'How much on coffee?' }]

describe('streamAiChat', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('relays reasoning and answer pieces and returns the finish reason', async () => {
    const fetchMock = stubFetch([
      'event:reasoning\ndata:{"text":"Adding up"}\n\nevent:answer\ndata:{"te',
      'xt":"£42"}\n\nevent:done\ndata:{"finishReason":"stop"}\n\n',
    ])
    const onReasoning = vi.fn()
    const onAnswer = vi.fn()

    const result = await streamAiChat(question, { onReasoning, onAnswer })

    expect(result).toEqual({ finishReason: 'stop' })
    expect(onReasoning).toHaveBeenCalledWith('Adding up')
    expect(onAnswer).toHaveBeenCalledWith('£42')
    const init = fetchMock.mock.calls[0][1] as RequestInit
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer token')
  })

  it('throws the server message on an error event', async () => {
    stubFetch(['event:error\ndata:{"message":"The AI assistant is busy right now."}\n\n'])

    await expect(streamAiChat(question, {})).rejects.toThrow('The AI assistant is busy right now.')
  })

  it('throws a readable error with the status when the request is refused', async () => {
    stubFetch([], 429)

    const error = await streamAiChat(question, {}).catch((e: unknown) => e)

    expect(error).toBeInstanceOf(AiChatError)
    expect((error as AiChatError).status).toBe(429)
    expect((error as AiChatError).message).toMatch(/Ask AI limit/)
  })

  it('throws when the stream ends before the reply is done', async () => {
    stubFetch(['event:answer\ndata:{"text":"partial"}\n\n'])

    await expect(streamAiChat(question, {})).rejects.toThrow('The reply was cut off')
  })
})

describe('parseSseEvents', () => {
  it('parses complete events and keeps the unfinished tail', () => {
    const buffer =
      'event:reasoning\ndata:{"text":"Adding up"}\n\n' +
      'event:answer\ndata:{"text":"£42"}\n\n' +
      'event:answer\ndata:{"te'

    const { events, rest } = parseSseEvents(buffer)

    expect(events).toEqual([
      { event: 'reasoning', data: '{"text":"Adding up"}' },
      { event: 'answer', data: '{"text":"£42"}' },
    ])
    expect(rest).toBe('event:answer\ndata:{"te')
  })

  it('handles CRLF line endings and a space after the colon', () => {
    const { events, rest } = parseSseEvents('event: done\r\ndata: {"finishReason":"stop"}\r\n\r\n')

    expect(events).toEqual([{ event: 'done', data: '{"finishReason":"stop"}' }])
    expect(rest).toBe('')
  })

  it('joins multi-line data and skips events without data', () => {
    const { events } = parseSseEvents(': comment\n\ndata:line one\ndata:line two\n\n')

    expect(events).toEqual([{ event: 'message', data: 'line one\nline two' }])
  })
})
