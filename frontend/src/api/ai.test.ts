import { describe, expect, it, vi } from 'vitest'
import { parseSseEvents } from './ai'

vi.mock('@/lib/supabase', () => ({ supabase: {} }))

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
