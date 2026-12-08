import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AiChatError, streamAiChat } from '@/api/ai'
import { AskAiDrawer } from './AskAiDrawer'

vi.mock('@/lib/supabase', () => ({ supabase: {} }))

vi.mock('@/api/ai', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/api/ai')>()
  return { ...actual, streamAiChat: vi.fn() }
})

const streamMock = vi.mocked(streamAiChat)

describe('AskAiDrawer', () => {
  beforeEach(() => {
    streamMock.mockReset()
  })

  it('streams a reply into the chat and sends the history on the next question', async () => {
    streamMock.mockImplementation(async (_messages, handlers) => {
      handlers.onReasoning?.('Summing groceries')
      handlers.onAnswer?.('You spent ')
      handlers.onAnswer?.('£42 this week.')
      return { finishReason: 'stop' }
    })
    const user = userEvent.setup()
    render(<AskAiDrawer isOpen onClose={() => {}} />)

    await user.type(screen.getByRole('textbox'), 'How much this week?{Enter}')

    expect(await screen.findByText('You spent £42 this week.')).toBeInTheDocument()
    expect(screen.getByText('How much this week?')).toBeInTheDocument()
    expect(screen.getByText('Show reasoning')).toBeInTheDocument()

    await user.type(screen.getByRole('textbox'), 'And last week?{Enter}')

    const secondCall = streamMock.mock.calls[1][0]
    expect(secondCall).toEqual([
      { role: 'user', content: 'How much this week?' },
      { role: 'assistant', content: 'You spent £42 this week.', reasoning: 'Summing groceries' },
      { role: 'user', content: 'And last week?' },
    ])
  })

  it('asks a suggestion when it is clicked', async () => {
    streamMock.mockResolvedValue({ finishReason: 'stop' })
    const user = userEvent.setup()
    render(<AskAiDrawer isOpen onClose={() => {}} />)

    await user.click(screen.getByRole('button', { name: 'How much did I spend this week?' }))

    expect(streamMock.mock.calls[0][0]).toEqual([{ role: 'user', content: 'How much did I spend this week?' }])
  })

  it('shows the error and leaves the failed exchange out of the history', async () => {
    streamMock.mockRejectedValueOnce(new AiChatError("You've reached the Ask AI limit for now.", 429))
    const user = userEvent.setup()
    render(<AskAiDrawer isOpen onClose={() => {}} />)

    await user.type(screen.getByRole('textbox'), 'Top brands?{Enter}')

    expect(await screen.findByRole('alert')).toHaveTextContent("You've reached the Ask AI limit for now.")

    streamMock.mockResolvedValueOnce({ finishReason: 'stop' })
    await user.type(screen.getByRole('textbox'), 'Try again{Enter}')
    expect(streamMock.mock.calls[1][0]).toEqual([{ role: 'user', content: 'Try again' }])
  })

  it('clears the conversation on New chat', async () => {
    streamMock.mockImplementation(async (_messages, handlers) => {
      handlers.onAnswer?.('Hello')
      return { finishReason: 'stop' }
    })
    const user = userEvent.setup()
    render(<AskAiDrawer isOpen onClose={() => {}} />)

    await user.type(screen.getByRole('textbox'), 'Hi{Enter}')
    expect(await screen.findByText('Hello')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'New chat' }))

    expect(screen.queryByText('Hello')).not.toBeInTheDocument()
    expect(screen.getByText('Financial Insights')).toBeInTheDocument()
  })
})
