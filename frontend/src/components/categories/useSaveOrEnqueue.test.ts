import { renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useServerStatus, type ServerStatus } from '@/context/ServerStatusContext'
import { useSaveOrEnqueue } from './useSaveOrEnqueue'

vi.mock('@/context/ServerStatusContext', () => ({ useServerStatus: vi.fn() }))

type Options = { onSuccess: () => void; onError?: (error: unknown) => void }

const enqueue = vi.fn<(label: string, fn: () => Promise<unknown>) => void>()
const mutate = vi.fn<(variables: string, options: Options) => void>()
const onQueued = vi.fn()
const onSaved = vi.fn()

function save(serverStatus: ServerStatus) {
  vi.mocked(useServerStatus).mockReturnValue({ serverStatus, enqueue })
  const { result } = renderHook(() => useSaveOrEnqueue())
  result.current('Category saved', mutate, 'payload', { onQueued, onSaved })
}

describe('useSaveOrEnqueue', () => {
  beforeEach(() => {
    vi.resetAllMocks()
  })

  it('saves immediately when the server is up', () => {
    save('up')

    expect(enqueue).not.toHaveBeenCalled()
    expect(mutate).toHaveBeenCalledWith('payload', { onSuccess: onSaved })
    expect(onQueued).not.toHaveBeenCalled()
  })

  it.each(['checking', 'starting'] as const)('queues the save while the server is %s', status => {
    save(status)

    expect(enqueue).toHaveBeenCalledWith('Category saved', expect.any(Function))
    expect(mutate).not.toHaveBeenCalled()
    expect(onQueued).toHaveBeenCalledOnce()
  })

  it('resolves the queued save once the mutation succeeds', async () => {
    mutate.mockImplementation((_, options) => options.onSuccess())
    save('starting')

    await expect(enqueue.mock.calls[0][1]()).resolves.toBeUndefined()
    expect(mutate).toHaveBeenCalledOnce()
  })

  it('rejects the queued save when the mutation fails, so it can be retried', async () => {
    const failure = new Error('boom')
    mutate.mockImplementation((_, options) => options.onError?.(failure))
    save('starting')

    await expect(enqueue.mock.calls[0][1]()).rejects.toBe(failure)
  })
})
