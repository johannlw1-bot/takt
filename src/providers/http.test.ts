import { afterEach, describe, expect, it, vi } from 'vitest'
import { createClient } from './http'

afterEach(() => vi.unstubAllGlobals())

/** fetch that answers after a tick, and rejects when its signal aborts. */
function stubFetch() {
  const fetch = vi.fn(
    (_url: string, { signal }: { signal?: AbortSignal } = {}) =>
      new Promise<Response>((resolve, reject) => {
        const timer = setTimeout(() => resolve(new Response('{"ok":true}')), 5)
        signal?.addEventListener('abort', () => {
          clearTimeout(timer)
          reject(new DOMException('aborted', 'AbortError'))
        })
      }),
  )
  vi.stubGlobal('fetch', fetch)
  return fetch
}

describe('http client', () => {
  it('shares one request between callers', async () => {
    const fetch = stubFetch()
    const get = createClient({ service: 'test' })
    await Promise.all([get('https://x/a'), get('https://x/a')])
    expect(fetch).toHaveBeenCalledOnce()
  })

  it('a caller does not inherit the abort of the one who started the request', async () => {
    const fetch = stubFetch()
    const get = createClient({ service: 'test' })
    const first = new AbortController()
    const a = get('https://x/a', first.signal)
    const b = get('https://x/a', new AbortController().signal)
    first.abort()
    await expect(a).rejects.toThrow('aborted')
    await expect(b).resolves.toEqual({ ok: true })
    expect(fetch).toHaveBeenCalledTimes(2)
  })
})
