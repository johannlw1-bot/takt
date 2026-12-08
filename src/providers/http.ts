/**
 * Shared HTTP for all providers: an in-memory cache (failed requests are evicted so they can be
 * retried) and an optional minimum interval between requests, for public instances with a
 * requests-per-second fair-use rule. Every caller handles errors: the network is an enhancement.
 */
export class HttpError extends Error {
  readonly status: number
  readonly body: string
  constructor(status: number, body: string, service: string) {
    super(`${service} ${status}`)
    this.status = status
    this.body = body
  }
}

interface ClientOptions {
  /** Name for errors and logs. */
  service: string
  maxCache?: number
  /** Minimum time between two requests to this service (ms). */
  minIntervalMs?: number
}

const sleep = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const timer = setTimeout(resolve, ms)
    signal?.addEventListener('abort', () => {
      clearTimeout(timer)
      reject(signal.reason)
    })
  })

export function createClient({ service, maxCache = 100, minIntervalMs = 0 }: ClientOptions) {
  const cache = new Map<string, Promise<unknown>>()
  let nextSlot = 0

  async function request<T>(url: string, signal?: AbortSignal): Promise<T> {
    if (minIntervalMs > 0) {
      const now = Date.now()
      const wait = Math.max(0, nextSlot - now)
      nextSlot = Math.max(now, nextSlot) + minIntervalMs
      if (wait > 0) await sleep(wait, signal)
    }
    const res = await fetch(url, { signal })
    if (!res.ok) throw new HttpError(res.status, await res.text().catch(() => ''), service)
    return (await res.json()) as T
  }

  return function get<T>(url: string, signal?: AbortSignal): Promise<T> {
    const hit = cache.get(url)
    if (hit) return hit as Promise<T>
    const pending = request<T>(url, signal)
    pending.catch(() => cache.delete(url))
    cache.set(url, pending)
    if (cache.size > maxCache) cache.delete(cache.keys().next().value!)
    return pending
  }
}
