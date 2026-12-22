// Sentry — server (Node) runtime init. Inert until a DSN is set. Config per
// skills.sentry.dev/sentry-nextjs-sdk. Accepts either SENTRY_DSN or the public one.
import * as Sentry from '@sentry/nextjs'
import { dataCollection } from '@/lib/sentry-data-collection'
import { scrubEvent, scrubSpan } from '@/lib/sentry-scrub'

const dsn = process.env.SENTRY_DSN ?? process.env.NEXT_PUBLIC_SENTRY_DSN

Sentry.init({
  dsn,
  enabled: !!dsn,
  dataCollection: dataCollection(),
  tracesSampleRate: process.env.NODE_ENV === 'development' ? 1.0 : 0.1,
  // No stack-frame locals: in the contact route they hold the visitor's name,
  // email, message and Turnstile token.
  includeLocalVariables: false,
  beforeSend: scrubEvent,
  beforeSendSpan: scrubSpan,
})
