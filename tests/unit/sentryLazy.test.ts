import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

/**
 * lib/sentry/lazy.ts: the browser SDK loads after the page is idle, and errors
 * raised before that are queued and sent once it is up, so none are lost.
 */
const captureException = vi.fn()
const captureRouterTransitionStart = vi.fn()
vi.mock('@/lib/sentry/init', () => ({ Sentry: { captureException, captureRouterTransitionStart } }))

async function freshModule() {
  vi.resetModules()
  return import('@/lib/sentry/lazy')
}

describe('lazy Sentry', () => {
  beforeEach(() => {
    vi.stubEnv('NEXT_PUBLIC_SENTRY_DSN', 'https://key@o1.ingest.sentry.io/1')
    captureException.mockClear()
    captureRouterTransitionStart.mockClear()
  })
  afterEach(() => vi.unstubAllEnvs())

  it('queues errors raised before the SDK loads and sends them, in order, once it does', async () => {
    const { captureError, loadSentry } = await freshModule()
    const first = new Error('first')
    captureError(first, { tags: { where: 'boundary' } })
    captureError('second')
    expect(captureException).not.toHaveBeenCalled()

    await loadSentry()
    expect(captureException.mock.calls).toEqual([
      [first, { tags: { where: 'boundary' } }],
      ['second', undefined],
    ])
  })

  it('sends straight away once loaded, and loads only once', async () => {
    const { captureError, loadSentry } = await freshModule()
    const a = loadSentry()
    const b = loadSentry()
    expect(a).toBe(b)
    await a
    captureError('later')
    expect(captureException).toHaveBeenCalledWith('later', undefined)
  })

  it('does nothing without a DSN, so nothing piles up', async () => {
    vi.stubEnv('NEXT_PUBLIC_SENTRY_DSN', '')
    const { captureError, loadSentry } = await freshModule()
    captureError(new Error('ignored'))
    await loadSentry()
    expect(captureException).not.toHaveBeenCalled()
  })

  it('ignores router transitions until the SDK is up, then forwards them', async () => {
    const { captureRouterTransitionStart: forward, loadSentry } = await freshModule()
    forward('/blog', 'push')
    expect(captureRouterTransitionStart).not.toHaveBeenCalled()
    await loadSentry()
    forward('/blog', 'push')
    expect(captureRouterTransitionStart).toHaveBeenCalledWith('/blog', 'push')
  })

  describe('scheduled load', () => {
    // A browser-like window with a controllable idle callback and input events.
    let idle: Map<number, () => void>
    let listeners: Map<string, Set<() => void>>
    beforeEach(() => {
      vi.useFakeTimers()
      idle = new Map()
      listeners = new Map()
      let next = 1
      vi.stubGlobal('window', {
        requestIdleCallback: (cb: () => void) => {
          idle.set(next, cb)
          return next++
        },
        cancelIdleCallback: (id: number) => idle.delete(id),
        addEventListener: (type: string, fn: () => void) => listeners.set(type, (listeners.get(type) ?? new Set()).add(fn)),
        removeEventListener: (type: string, fn: () => void) => listeners.get(type)?.delete(fn),
      })
    })
    afterEach(() => {
      vi.useRealTimers()
      vi.unstubAllGlobals()
    })
    const runIdle = () => {
      const cbs = [...idle.values()]
      idle.clear()
      cbs.forEach((cb) => cb())
    }
    const input = (type: string) => listeners.get(type)?.forEach((fn) => fn())

    it('loads once the visitor has left the page alone and the browser is idle', async () => {
      const { scheduleSentry, sentryLoaded, QUIET_MS } = await freshModule()
      scheduleSentry()
      vi.advanceTimersByTime(QUIET_MS - 1)
      expect(idle.size).toBe(0)
      vi.advanceTimersByTime(1)
      expect(idle.size).toBe(1)
      runIdle()
      await sentryLoaded
      // Loaded: it listens to nothing any more.
      expect([...listeners.values()].every((set) => set.size === 0)).toBe(true)
    })

    it('a tap or scroll starts the quiet wait again, even once the idle callback is queued', async () => {
      const { scheduleSentry, QUIET_MS } = await freshModule()
      scheduleSentry()
      vi.advanceTimersByTime(QUIET_MS - 1000)
      input('scroll')
      vi.advanceTimersByTime(QUIET_MS - 1)
      expect(idle.size).toBe(0)
      vi.advanceTimersByTime(1)
      expect(idle.size).toBe(1)
      input('pointerdown')
      expect(idle.size).toBe(0)
      vi.advanceTimersByTime(QUIET_MS)
      expect(idle.size).toBe(1)
    })

    it('a page change before the load starts the wait again; after it, page changes are traced', async () => {
      const lazy = await freshModule()
      lazy.scheduleSentry()
      vi.advanceTimersByTime(lazy.QUIET_MS)
      expect(idle.size).toBe(1)

      // The visitor taps a link: the waiting load is cancelled ...
      lazy.captureRouterTransitionStart('/blog/post', 'push')
      expect(idle.size).toBe(0)
      vi.advanceTimersByTime(lazy.QUIET_MS - 1)
      expect(idle.size).toBe(0)
      // ... and waits again, quiet time and all, on the new page.
      vi.advanceTimersByTime(1)
      expect(idle.size).toBe(1)
      runIdle()
      await lazy.sentryLoaded
      lazy.captureRouterTransitionStart('/builds', 'push')
      expect(captureRouterTransitionStart).toHaveBeenCalledWith('/builds', 'push')
    })
  })
})
