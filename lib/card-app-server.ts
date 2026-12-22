import 'server-only'
import { NextResponse, type NextRequest } from 'next/server'
import { CARD } from '@/lib/card'
import { mintSession, openShortLived, sealShortLived, SESSION_COOKIE, validSession } from '@/lib/card-token'
import { checkRateLimit, getClientIp, rateLimitIpKey } from '@/lib/security/rateLimiter'
import { parseJsonBody, validateRequestSize } from '@/lib/security/validation'

/**
 * What the card app's API routes (app/api/card/passkey, app/api/card/link)
 * share: JSON in and out, never cached, the session cookie and the passkey
 * ceremony's challenge cookie.
 */

const CHALLENGE_COOKIE = 'n8_card_challenge'
const CHALLENGE_TTL_SECONDS = 5 * 60

const NO_STORE = { 'Cache-Control': 'private, no-store' }

export const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: NO_STORE })

/** The request's JSON object, or a response that refuses it. */
export async function readJson(request: NextRequest): Promise<{ data: Record<string, unknown> } | { refused: NextResponse }> {
  if (!request.headers.get('content-type')?.toLowerCase().startsWith('application/json')) return { refused: json({ error: 'Expected JSON.' }, 415) }
  const text = await request.text()
  const size = validateRequestSize(text)
  if (!size.success) return { refused: json({ error: size.error }, size.statusCode) }
  const parsed = parseJsonBody(text)
  if (!parsed.success || !parsed.data || typeof parsed.data !== 'object' || Array.isArray(parsed.data)) return { refused: json({ error: 'Expected a JSON object.' }, 400) }
  return { data: parsed.data as Record<string, unknown> }
}

/**
 * The passkey routes' per-IP limit, counted before anything else is looked at:
 * a response that refuses the request, or null to go on. While the counters
 * can't be reached, unlocking still works (a passkey can't be guessed) and
 * adding one doesn't (it starts with a typed code).
 */
export async function passkeyLimit(request: NextRequest, ceremony: 'register' | 'login'): Promise<NextResponse | null> {
  const result = await checkRateLimit('passkey-ip', rateLimitIpKey(getClientIp(request.headers)))
  if (result.allowed) return null
  if (result.reason === 'limited') return json({ error: 'Too many tries. Please wait an hour and try again.' }, 429)
  return ceremony === 'login' ? null : json({ error: 'Unavailable.' }, 503)
}

/** Whether the request comes from the unlocked card app. */
export const hasSession = (request: NextRequest) => validSession(request.cookies.get(SESSION_COOKIE)?.value)

/** HttpOnly, Secure, SameSite=Strict: only this site's own pages ever send it. */
const cookieOptions = (maxAge: number, path = '/') => ({ httpOnly: true, secure: true, sameSite: 'strict' as const, path, maxAge })

/** Sets the session cookie on a response; false when CARD_SESSION_KEY is unset. */
export async function startSession(response: NextResponse): Promise<boolean> {
  const session = await mintSession()
  if (!session) return false
  response.cookies.set(SESSION_COOKIE, session.value, cookieOptions(session.maxAge))
  return true
}

/** Remembers a ceremony's challenge (and which ceremony) in a signed, five-minute cookie. */
export async function rememberChallenge(response: NextResponse, purpose: 'register' | 'login', challenge: string): Promise<boolean> {
  const sealed = await sealShortLived(`${purpose}:${challenge}`, CHALLENGE_TTL_SECONDS)
  if (!sealed) return false
  response.cookies.set(CHALLENGE_COOKIE, sealed, cookieOptions(CHALLENGE_TTL_SECONDS, '/api/card/passkey'))
  return true
}

/** The challenge this browser was given for that ceremony, or null. */
export async function readChallenge(request: NextRequest, purpose: 'register' | 'login'): Promise<string | null> {
  const opened = await openShortLived(request.cookies.get(CHALLENGE_COOKIE)?.value)
  return opened?.startsWith(`${purpose}:`) ? opened.slice(purpose.length + 1) : null
}

/** Spends the challenge cookie: every answer to a verify step clears it, so a challenge is used once. */
export function spendChallenge<T extends NextResponse>(response: T): T {
  response.cookies.set(CHALLENGE_COOKIE, '', cookieOptions(0, '/api/card/passkey'))
  return response
}

/** The card's name for the passkey prompts. */
export const RP_NAME = `${CARD.firstName}'s card`
