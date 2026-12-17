/**
 * Sentry in the browser, loaded lazily: the SDK and its tracing are most of a
 * 124 KB gzip chunk and about a second of script time on a phone, so they load
 * once the page is idle instead of on the critical path. Until then, errors are
 * queued here (and by instrumentation-client.ts's early listeners) and sent as
 * soon as the SDK is up, so nothing is lost.
 *
 * Client code reports errors with captureError(), never by importing
 * @sentry/nextjs directly: a direct import would pull the SDK back into the
 * first load.
 */
import type * as SentryNext from '@sentry/nextjs'

type Sentry = typeof SentryNext
type Context = Parameters<Sentry['captureException']>[1]

let sentry: Sentry | null = null
let loading: Promise<void> | null = null
const queue: [unknown, Context][] = []
/** The wait before a scheduled load (scheduleSentry), cancellable. */
let pending: { cancel: () => void } | null = null

/** Report an error to Sentry: now if it has loaded, else as soon as it does. */
export function captureError(error: unknown, context?: Context) {
  // No DSN, no Sentry: nothing will ever send the queue.
  if (!process.env.NEXT_PUBLIC_SENTRY_DSN) return
  if (sentry) sentry.captureException(error, context)
  else queue.push([error, context])
}

let markLoaded: () => void = () => {}
/** Resolves once the SDK is up, however its load was started. */
export const sentryLoaded = new Promise<void>((resolve) => (markLoaded = resolve))

/** Load and start the SDK (once), then send anything queued before it. */
export function loadSentry(): Promise<void> {
  pending?.cancel()
  pending = null
  loading ??= import('./init')
    .then(({ Sentry }) => {
      sentry = Sentry
      for (const [error, context] of queue.splice(0)) Sentry.captureException(error, context)
      markLoaded()
    })
    .catch(() => {
      // Offline or blocked: the page works the same without error reporting.
    })
  return loading
}

/**
 * How long a page change pushes the SDK's load back: long enough for the next
 * page to arrive and draw on a slow phone (2026-12-17: from the homepage, the
 * SDK's download competed with the next page's data and its start-up ran as a
 * 1-1.5 s task right as that page was meant to appear).
 */
export const SETTLE_AFTER_NAVIGATION_MS = 4_000

/**
 * Loads the SDK once the page is idle (at most `timeout` ms later), and never
 * in the middle of a page change: a navigation before it has started cancels
 * the wait and begins a new one once the next page has had time to settle.
 */
export function scheduleSentry({ delay = 0, timeout = 8_000 }: { delay?: number; timeout?: number } = {}) {
  if (sentry || loading) return
  pending?.cancel()
  const wait = setTimeout(() => {
    if (!('requestIdleCallback' in window)) {
      // Safari has no idle callback: a fixed pause instead.
      const later = setTimeout(() => void loadSentry(), 3_000)
      pending = { cancel: () => clearTimeout(later) }
      return
    }
    const idle = window.requestIdleCallback(() => void loadSentry(), { timeout })
    pending = { cancel: () => window.cancelIdleCallback(idle) }
  }, delay)
  pending = { cancel: () => clearTimeout(wait) }
}

/** App Router navigations: traced once the SDK is up; before that, they push its load back. */
export function captureRouterTransitionStart(...args: Parameters<Sentry['captureRouterTransitionStart']>) {
  if (sentry) sentry.captureRouterTransitionStart(...args)
  else if (pending) scheduleSentry({ delay: SETTLE_AFTER_NAVIGATION_MS })
}
