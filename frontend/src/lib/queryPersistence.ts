const VERSION = 1
const PFX = 'cl_cache_'

export function getCached<T>(key: string): T | undefined {
  try {
    const raw = localStorage.getItem(PFX + key)
    if (!raw) return undefined
    const { v, data } = JSON.parse(raw)
    return v === VERSION ? (data as T) : undefined
  } catch { return undefined }
}

export function setCached<T>(key: string, data: T): void {
  try {
    localStorage.setItem(PFX + key, JSON.stringify({ v: VERSION, data }))
  } catch {
    // quota exceeded — safe to ignore
  }
}
