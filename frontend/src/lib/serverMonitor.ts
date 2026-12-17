import type { AxiosInstance, InternalAxiosRequestConfig } from 'axios'

export type ServerStatus = 'checking' | 'starting' | 'up'

type Timer = ReturnType<typeof setTimeout>

const HEALTH_URL = `${import.meta.env.VITE_API_URL}/actuator/health`

/** A running server always answers within this time, so silence for longer means it's starting. */
export const SLOW_RESPONSE_MS = 5000
/** How long an API request may stay unanswered before the health check runs alongside it. */
const SLOW_REQUEST_MS = 3000
const RETRY_INTERVAL_MS = 4000
const HEALTH_TIMEOUT_MS = 15_000

/** Sent by the host's proxy while the app itself is unavailable, so not proof that it's up. */
const GATEWAY_ERRORS = new Set([502, 503, 504])

/**
 * Tracks whether the backend is awake. The live demo's host puts it to sleep when idle, and
 * holds requests open (for up to a minute) while it wakes, so waiting for an error isn't enough.
 *
 * - `starting`: a health check failed, or nothing was answered for `SLOW_RESPONSE_MS`.
 * - `up`: the health check passed, or any API request got an answer.
 *
 * Health is checked at the start, and again whenever an API request is slow or fails to connect.
 * Returns a function that stops the monitor.
 */
export function startServerMonitor(
  client: AxiosInstance,
  onChange: (status: ServerStatus, previous: ServerStatus) => void,
): () => void {
  let status: ServerStatus = 'checking'
  // Identifies the running check; results that arrive after it ended are ignored
  let currentCheck: symbol | null = null
  let startingTimer: Timer | undefined
  let retryTimer: Timer | undefined
  const requestTimers = new Map<InternalAxiosRequestConfig, Timer>()

  function setStatus(next: ServerStatus) {
    if (next === status) return
    const previous = status
    status = next
    onChange(next, previous)
  }

  function endCheck() {
    currentCheck = null
    clearTimeout(startingTimer)
    clearTimeout(retryTimer)
  }

  function markUp() {
    endCheck()
    setStatus('up')
  }

  function markStarting() {
    // Without a connection there's no telling what the server is doing
    if (navigator.onLine) setStatus('starting')
  }

  async function probe(check: symbol) {
    let healthy = false
    try {
      const res = await fetch(HEALTH_URL, { signal: AbortSignal.timeout(HEALTH_TIMEOUT_MS) })
      healthy = res.ok
    } catch {
      // unreachable or timed out
    }
    if (check !== currentCheck) return
    if (healthy) {
      markUp()
      return
    }
    markStarting()
    retryTimer = setTimeout(() => void probe(check), RETRY_INTERVAL_MS)
  }

  /** Checks health until the server answers; silence for `graceMs` counts as starting. */
  function checkHealth(graceMs: number) {
    if (currentCheck) return
    const check = Symbol('health check')
    currentCheck = check
    startingTimer = setTimeout(markStarting, graceMs)
    void probe(check)
  }

  const graceAfterSlowRequest = SLOW_RESPONSE_MS - SLOW_REQUEST_MS

  function settleRequest(config: InternalAxiosRequestConfig | undefined) {
    if (!config) return
    clearTimeout(requestTimers.get(config))
    requestTimers.delete(config)
  }

  const requestInterceptor = client.interceptors.request.use((config) => {
    requestTimers.set(config, setTimeout(() => {
      requestTimers.delete(config)
      checkHealth(graceAfterSlowRequest)
    }, SLOW_REQUEST_MS))
    return config
  })

  const responseInterceptor = client.interceptors.response.use(
    (response) => {
      settleRequest(response.config)
      markUp()
      return response
    },
    (error) => {
      settleRequest(error.config)
      if (error.response) {
        if (!GATEWAY_ERRORS.has(error.response.status)) markUp()
      } else if (error.code === 'ERR_NETWORK') {
        checkHealth(graceAfterSlowRequest)
      }
      return Promise.reject(error)
    },
  )

  checkHealth(SLOW_RESPONSE_MS)

  return () => {
    endCheck()
    requestTimers.forEach((timer) => clearTimeout(timer))
    requestTimers.clear()
    client.interceptors.request.eject(requestInterceptor)
    client.interceptors.response.eject(responseInterceptor)
  }
}
