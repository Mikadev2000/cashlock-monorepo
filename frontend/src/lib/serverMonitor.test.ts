import axios, { AxiosError, type AxiosAdapter, type AxiosResponse } from 'axios'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SLOW_RESPONSE_MS, startServerMonitor, type ServerStatus } from './serverMonitor'

const never = () => new Promise<never>(() => {})
const healthy = async () => new Response('{"status":"UP"}')
const refused = async () => { throw new TypeError('Failed to fetch') }

describe('startServerMonitor', () => {
  const fetchMock = vi.fn<typeof fetch>()
  let changes: ServerStatus[]
  let stop: () => void

  function start(adapter: AxiosAdapter = never) {
    const client = axios.create({ adapter })
    stop = startServerMonitor(client, (status) => changes.push(status))
    return client
  }

  const respondWith = (status: number): AxiosAdapter => async (config) => {
    const response = { status, data: null, statusText: '', headers: {}, config } as AxiosResponse
    if (status < 400) return response
    throw new AxiosError('failed', 'ERR_BAD_RESPONSE', config, null, response)
  }
  const networkError: AxiosAdapter = async (config) => {
    throw new AxiosError('Network Error', 'ERR_NETWORK', config)
  }

  beforeEach(() => {
    vi.useFakeTimers()
    vi.stubGlobal('fetch', fetchMock)
    fetchMock.mockReset()
    changes = []
  })

  afterEach(() => {
    stop()
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('goes straight to up when the server is awake', async () => {
    fetchMock.mockImplementation(healthy)
    start()
    await vi.advanceTimersByTimeAsync(SLOW_RESPONSE_MS * 2)
    expect(changes).toEqual(['up'])
  })

  it('reports starting when the health check hangs instead of failing', async () => {
    fetchMock.mockImplementation(never)
    start()
    await vi.advanceTimersByTimeAsync(SLOW_RESPONSE_MS - 1)
    expect(changes).toEqual([])
    await vi.advanceTimersByTimeAsync(1)
    expect(changes).toEqual(['starting'])
  })

  it('reports starting at once when the health check fails, then retries until it passes', async () => {
    fetchMock.mockImplementationOnce(refused).mockImplementation(healthy)
    start()
    await vi.advanceTimersByTimeAsync(0)
    expect(changes).toEqual(['starting'])
    await vi.advanceTimersByTimeAsync(5000)
    expect(changes).toEqual(['starting', 'up'])
  })

  it('is up as soon as data loads, even if the health check still hangs', async () => {
    fetchMock.mockImplementation(never)
    const client = start(respondWith(200))
    await vi.advanceTimersByTimeAsync(SLOW_RESPONSE_MS)
    await client.get('/data')
    expect(changes).toEqual(['starting', 'up'])
  })

  it('counts an error answered by the app as up, but not a gateway error', async () => {
    fetchMock.mockImplementation(never)
    let status = 503
    const client = start((config) => respondWith(status)(config))
    await client.get('/data').catch(() => {})
    expect(changes).toEqual([])
    status = 404
    await client.get('/data').catch(() => {})
    expect(changes).toEqual(['up'])
  })

  it('notices the server went back to sleep when a later request hangs', async () => {
    fetchMock.mockImplementationOnce(healthy).mockImplementation(never)
    const client = start()
    await vi.advanceTimersByTimeAsync(0)
    void client.get('/data')
    await vi.advanceTimersByTimeAsync(SLOW_RESPONSE_MS)
    expect(changes).toEqual(['up', 'starting'])
  })

  it('stays up when one request is slow but the server is healthy', async () => {
    fetchMock.mockImplementation(healthy)
    const client = start()
    await vi.advanceTimersByTimeAsync(0)
    void client.get('/data')
    await vi.advanceTimersByTimeAsync(SLOW_RESPONSE_MS * 2)
    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(changes).toEqual(['up'])
  })

  it('checks health when a later request cannot connect', async () => {
    fetchMock.mockImplementationOnce(healthy).mockImplementation(refused)
    const client = start(networkError)
    await vi.advanceTimersByTimeAsync(0)
    await client.get('/data').catch(() => {})
    await vi.advanceTimersByTimeAsync(0)
    expect(changes).toEqual(['up', 'starting'])
  })

  it('does not blame the server while the browser is offline', async () => {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false)
    fetchMock.mockImplementation(refused)
    start()
    await vi.advanceTimersByTimeAsync(SLOW_RESPONSE_MS * 2)
    expect(changes).toEqual([])
  })
})
