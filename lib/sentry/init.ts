// The browser Sentry SDK and its configuration, loaded lazily by lib/sentry/lazy.ts
// (never import this module statically from client code).
import * as Sentry from '@sentry/nextjs'
import { dataCollection } from '@/lib/sentry-data-collection'
import { hasPrivateCode, scrubEvent, scrubSpan, stripCodes } from '@/lib/sentry-scrub'

Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  enabled: !!process.env.NEXT_PUBLIC_SENTRY_DSN,
  // Same-origin tunnel (app/monitoring/route.ts), so ad blockers and the CSP
  // let events through.
  tunnel: '/monitoring',
  // NOTE: sends the visitor's IP and request headers to Sentry, and Session
  // Replay records visits that hit an error (text masked by default). Disclose
  // this in the privacy policy, or turn userInfo off / drop the replay
  // integration if you'd rather not. No request or response bodies, and no cookies.
  dataCollection: dataCollection(),
  tracesSampleRate: process.env.NODE_ENV === 'development' ? 1.0 : 0.1,
  beforeSend: scrubEvent,
  beforeSendSpan: scrubSpan,
  // Ordinary visits are not recorded. The replay keeps the last minute or so in
  // the browser's memory and sends it only when an error is reported, then
  // goes on recording that visit. The privacy page says so: keep them in step.
  replaysSessionSampleRate: 0,
  replaysOnErrorSampleRate: 1.0,
})

// A recording lists the addresses it visited: `beforeSend` doesn't see that list, an event processor does.
Sentry.getClient()?.addEventProcessor((event) => ((event.type as string | undefined) === 'replay_event' ? stripCodes(event) : event))

// Session Replay is a further chunk of its own, added once the SDK is up. It
// copies the page itself, links included, so it stays out of a page opened
// with a private code in its address (a card link), where every copy would
// hold the code.
if (!hasPrivateCode(window.location.href)) {
  import('@sentry/replay')
    .then(({ replayIntegration }) => Sentry.addIntegration(replayIntegration({ beforeAddRecordingEvent: (event) => stripCodes(event) })))
    .catch(() => {
      // Offline or blocked: errors are still reported, just without a replay.
    })
}

export { Sentry }
