import { checkRateLimit, releaseRateLimit } from '@/lib/security/rateLimiter'

/**
 * How often one address may be signed up in a day, for the newsletter and the
 * waitlist. Two counts, so a try that failed is never mistaken for one that
 * worked:
 *
 * - Accepted tries (`<list>-recipient`): past it, the address has had its
 *   sign-ups for today, and the visitor gets the usual answer with nothing sent.
 * - Failed tries (`<list>-failed`): past it, the visitor is told plainly that
 *   it isn't working. A failed try can still have reached the address (a
 *   timeout after the email went out), so these are limited too.
 *
 * Both are counted before anything is sent, so many requests at once can't
 * get past either, and the one that turns out not to apply is given back. A
 * request that dies halfway leaves both counted.
 */
export type SignupTry =
  /** Go ahead, then say how it went. */
  | { state: 'go'; accepted: () => Promise<void>; failed: () => Promise<void> }
  /** This address had its sign-ups for today: the usual answer, nothing sent. */
  | { state: 'had' }
  /** Too many failed tries for this address today. */
  | { state: 'failing' }
  /** The counters can't be reached, so nothing may be sent. */
  | { state: 'unavailable' }

export async function signupTry(list: 'newsletter' | 'waitlist', key: string): Promise<SignupTry> {
  const failedScope = `${list}-failed` as const
  const acceptedScope = `${list}-recipient` as const

  const failures = await checkRateLimit(failedScope, key)
  if (!failures.allowed) return { state: failures.reason === 'limited' ? 'failing' : 'unavailable' }

  const accepted = await checkRateLimit(acceptedScope, key)
  if (!accepted.allowed) {
    await releaseRateLimit(failedScope, key)
    return { state: accepted.reason === 'limited' ? 'had' : 'unavailable' }
  }
  return {
    state: 'go',
    accepted: () => releaseRateLimit(failedScope, key),
    failed: () => releaseRateLimit(acceptedScope, key),
  }
}
