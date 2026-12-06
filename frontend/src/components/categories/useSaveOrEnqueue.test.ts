import { createElement, type ReactNode } from 'react'
import { renderHook, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useServerStatus, type ServerStatus } from '@/context/ServerStatusContext'
import { useCreateOrReuse, useSaveOrEnqueue } from './useSaveOrEnqueue'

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

describe('useCreateOrReuse', () => {
  const onDone = vi.fn()
  let queryClient: QueryClient

  beforeEach(() => {
    vi.resetAllMocks()
    queryClient = new QueryClient()
  })

  function create(serverStatus: ServerStatus, existingName?: string) {
    vi.mocked(useServerStatus).mockReturnValue({ serverStatus, enqueue })
    const wrapper = ({ children }: { children: ReactNode }) =>
      createElement(QueryClientProvider, { client: queryClient }, children)
    const { result } = renderHook(() => useCreateOrReuse(), { wrapper })
    result.current({
      label: 'Brand saved',
      name: 'Tesco',
      existingName,
      mutate,
      payload: 'payload',
      queryKey: ['brands'],
      onDone,
    })
  }

  it('reuses an existing entry without saving', () => {
    create('up', 'TESCO')

    expect(onDone).toHaveBeenCalledWith('TESCO')
    expect(mutate).not.toHaveBeenCalled()
    expect(enqueue).not.toHaveBeenCalled()
  })

  it('refreshes the list before reporting a live save', async () => {
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries')
    mutate.mockImplementation((_, options) => options.onSuccess())
    create('up')

    await waitFor(() => expect(onDone).toHaveBeenCalledWith('Tesco'))
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['brands'] })
    expect(invalidate.mock.invocationCallOrder[0]).toBeLessThan(onDone.mock.invocationCallOrder[0])
  })

  it('reports a queued save immediately, without refreshing', () => {
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries')
    create('starting')

    expect(enqueue).toHaveBeenCalledWith('Brand saved', expect.any(Function))
    expect(onDone).toHaveBeenCalledWith('Tesco')
    expect(invalidate).not.toHaveBeenCalled()
  })
})
