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
 * How long the visitor must leave the page alone before the SDK loads.
 *
 * 2026-12-17: on a throttled phone the SDK (165 KB, then a 1-2.3 s start-up
 * task) loaded on the old "idle, or 8 s at most" timer, which is about when a
 * visitor who scrolled to N8's Notions taps a post: its download competed with
 * the next page's, and its start-up held that page back until it finished.
 * Once it starts downloading it cannot be stopped, so it waits for a quiet
 * moment instead: no tap, key, scroll or wheel for this long, and no page change.
 * Errors before then are queued, not lost.
 */
export const QUIET_MS = 5_000
const INPUTS = ['pointerdown', 'touchstart', 'keydown', 'wheel', 'scroll'] as const

/**
 * Loads the SDK once the visitor has left the page alone for QUIET_MS and the
 * browser is idle. Any input starts the quiet wait again; a page change
 * (captureRouterTransitionStart) does too.
 */
export function scheduleSentry() {
  if (sentry || loading) return
  pending?.cancel()
  let idle: number | undefined
  const armed = () => {
    if ('requestIdleCallback' in window) idle = window.requestIdleCallback(() => void loadSentry(), { timeout: 2_000 })
    else void loadSentry()
  }
  let quiet = setTimeout(armed, QUIET_MS)
  const onInput = () => {
    clearTimeout(quiet)
    if (idle !== undefined) window.cancelIdleCallback(idle)
    idle = undefined
    quiet = setTimeout(armed, QUIET_MS)
  }
  const options = { capture: true, passive: true }
  for (const type of INPUTS) window.addEventListener(type, onInput, options)
  pending = {
    cancel: () => {
      clearTimeout(quiet)
      if (idle !== undefined) window.cancelIdleCallback(idle)
      for (const type of INPUTS) window.removeEventListener(type, onInput, options)
    },
  }
}

/** App Router navigations: traced once the SDK is up; before that, they start its quiet wait again. */
export function captureRouterTransitionStart(...args: Parameters<Sentry['captureRouterTransitionStart']>) {
  if (sentry) sentry.captureRouterTransitionStart(...args)
  else if (pending) scheduleSentry()
}
