// Sentry in the browser. Inert until NEXT_PUBLIC_SENTRY_DSN is set (no DSN =
// no SDK download, no network calls). The SDK itself loads lazily, once the
// page is idle (lib/sentry/lazy.ts); until then these listeners catch any
// error so it is reported once the SDK is up.
import { captureError, captureRouterTransitionStart, scheduleSentry, sentryLoaded } from '@/lib/sentry/lazy'

const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN

if (dsn && typeof window !== 'undefined') {
  const onError = (event: ErrorEvent) => captureError(event.error ?? event.message)
  const onRejection = (event: PromiseRejectionEvent) => captureError(event.reason)
  window.addEventListener('error', onError)
  window.addEventListener('unhandledrejection', onRejection)

  void sentryLoaded.then(() => {
    // From here Sentry's own global handlers report errors.
    window.removeEventListener('error', onError)
    window.removeEventListener('unhandledrejection', onRejection)
  })
  // Once the visitor has left the page alone for a moment, never mid tap or page change (lib/sentry/lazy.ts).
  const start = () => scheduleSentry()
  if (document.readyState === 'complete') start()
  else window.addEventListener('load', start, { once: true })
}

// App Router navigations: traced once the SDK has loaded, and until then they push its load back.
export const onRouterTransitionStart = captureRouterTransitionStart
