import * as Sentry from '@sentry/nextjs'
import { EmailRefusedError } from '@/lib/email/refused'
import { KitError } from '@/lib/newsletter/kit'
import { ALERT_TAG } from '@/lib/sentry-scrub'

/**
 * Tells the owner, through Sentry, that something a visitor relied on failed:
 * a form that did not go through, an email that was not sent. Server only.
 *
 * It never says who the visitor was. `what` is a fixed sentence and `cause` a
 * short code (alertCause), never an address, a name or a message; and
 * `beforeSend` (lib/sentry-scrub.ts) takes the request, the visitor's IP and
 * the breadcrumbs off every alert.
 *
 * The same alert goes out at most once in REPEAT_MS from one server instance,
 * so an outage does not use up the Sentry plan.
 */

const REPEAT_MS = 10 * 60 * 1000
const lastSent = new Map<string, number>()

export function alertOwner(what: string, { cause, level = 'error' }: { cause?: string; level?: 'error' | 'warning' } = {}): void {
  const message = cause ? `${what} (${cause})` : what
  const now = Date.now()
  const last = lastSent.get(message)
  if (last !== undefined && now - last < REPEAT_MS) return
  lastSent.set(message, now)
  try {
    Sentry.captureMessage(message, {
      level,
      // One issue per kind of failure, whatever its cause this time.
      fingerprint: [ALERT_TAG, what],
      tags: { [ALERT_TAG]: 'yes', ...(cause ? { cause } : {}) },
    })
  } catch {
    // An alert that can't be sent must never break the form it is about.
  }
}

/** What went wrong, as a code that can hold nothing personal. */
export function alertCause(error: unknown): string {
  if (error instanceof EmailRefusedError) return error.code.slice(0, 60)
  if (error instanceof KitError) return error.status ? `Kit ${error.status}` : 'Kit unreachable'
  return error instanceof Error ? error.name.slice(0, 60) : 'error'
}
