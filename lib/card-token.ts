/**
 * (No `server-only` import: scripts/card-link.mjs runs this under plain Node.
 * Its secrets are server-only env vars, which a browser bundle never gets.)
 *
 * The card's access tokens and the card app's session (owner, 2026-12-13:
 * "We shouldn't be able to go to /card unless we have the token created by
 * the QR code. It should have a limited life and get updated often
 * automatically"; docs/DECISIONS.md, "The card behind a token").
 *
 * Both are stateless: a few bytes and an HMAC-SHA256 over them, keyed by a
 * Worker secret, so nothing is stored and rotating the secret voids every one
 * at once. WebCrypto only, so the same code runs on the Worker and under
 * `next start`.
 *
 * - A card token (`/card?k=<token>`, CARD_TOKEN_KEY) says which card it opens
 *   and until when: `business` (the n8builds number), `personal` (his cell) or
 *   `printed` (no number, for a code that cannot change).
 * - A session (the `n8_card_session` cookie, CARD_SESSION_KEY) says the card
 *   app was unlocked with his passkey, until when.
 */

export const CARD_KINDS = ['business', 'personal', 'printed'] as const
export type CardKind = (typeof CARD_KINDS)[number]

/** How long a link the card app makes stays good. One constant to change. */
export const CARD_TOKEN_TTL_SECONDS = 7 * 24 * 60 * 60

/** How long a printed-kind token stays good: a printed code cannot be updated, so years. */
export const PRINTED_TOKEN_TTL_SECONDS = 5 * 365 * 24 * 60 * 60

/** How long one passkey unlock keeps the card app open, unless CARD_SESSION_TTL_SECONDS says otherwise. */
export const SESSION_TTL_SECONDS = 30 * 24 * 60 * 60

/**
 * The session length in force: CARD_SESSION_TTL_SECONDS when it holds a whole
 * number from 60 up to SESSION_TTL_SECONDS (a Worker setting, so a short test
 * length needs no deploy), else SESSION_TTL_SECONDS.
 */
export function sessionTtlSeconds(env: Env = process.env): number {
  const set = Number(env.CARD_SESSION_TTL_SECONDS?.trim())
  return Number.isInteger(set) && set >= 60 && set <= SESSION_TTL_SECONDS ? set : SESSION_TTL_SECONDS
}

export const SESSION_COOKIE = 'n8_card_session'

type Env = Record<string, string | undefined>

// One letter per kind in the token's bytes.
const KIND_CODE: Record<CardKind, number> = { business: 0x62, personal: 0x70, printed: 0x63 }
const VERSION = 1
// The signature is HMAC-SHA256 cut to 128 bits: plenty against forgery, and it keeps the QR code coarse.
const SIG_BYTES = 16
// Each purpose signs with its own label, so a token can never pass as a session, or the other way round.
type Purpose = 'card-token' | 'card-session' | 'card-challenge'

const encoder = new TextEncoder()

export function base64Url(bytes: Uint8Array): string {
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

export function fromBase64Url(text: string): Uint8Array<ArrayBuffer> | null {
  if (!/^[\w-]*$/.test(text)) return null
  try {
    const binary = atob(text.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(text.length / 4) * 4, '='))
    const bytes = new Uint8Array(binary.length)
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
    return bytes
  } catch {
    return null
  }
}

/** A secret long enough to sign with, or null (the feature stays off). */
function secret(value: string | undefined): string | null {
  const trimmed = value?.trim()
  return trimmed && trimmed.length >= 16 ? trimmed : null
}

async function hmac(key: string, purpose: Purpose, data: Uint8Array): Promise<Uint8Array> {
  const cryptoKey = await crypto.subtle.importKey('raw', encoder.encode(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  const message = new Uint8Array([...encoder.encode(`${purpose}\n`), ...data])
  return new Uint8Array(await crypto.subtle.sign('HMAC', cryptoKey, message)).slice(0, SIG_BYTES)
}

/** Compares two byte strings in time that does not depend on where they differ. */
export function sameBytes(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i]
  return diff === 0
}

/** `<payload>.<signature>`, both base64url. */
async function seal(key: string, purpose: Purpose, payload: Uint8Array): Promise<string> {
  return `${base64Url(payload)}.${base64Url(await hmac(key, purpose, payload))}`
}

/** The payload of a sealed string whose signature checks out, or null. */
async function open(key: string, purpose: Purpose, sealed: string | null | undefined): Promise<Uint8Array | null> {
  if (!sealed || sealed.length > 512) return null
  const [rawPayload, rawSig, extra] = sealed.split('.')
  if (extra !== undefined || !rawPayload || !rawSig) return null
  const payload = fromBase64Url(rawPayload)
  const sig = fromBase64Url(rawSig)
  if (!payload || !sig) return null
  return sameBytes(sig, await hmac(key, purpose, payload)) ? payload : null
}

const nowSeconds = (now: number) => Math.floor(now / 1000)

function writeUint32(view: DataView, at: number, value: number) {
  view.setUint32(at, Math.min(Math.max(0, Math.floor(value)), 0xffffffff))
}

export interface CardToken {
  kind: CardKind
  /** Seconds since the epoch. */
  expires: number
}

/**
 * A token for one card kind, good for `ttlSeconds`: version, kind, expiry and
 * four random bytes (so two links made in the same second differ), then the
 * signature. About 37 characters. Null while CARD_TOKEN_KEY is unset.
 */
export async function mintCardToken(
  kind: CardKind,
  { env = process.env, now = Date.now(), ttlSeconds = kind === 'printed' ? PRINTED_TOKEN_TTL_SECONDS : CARD_TOKEN_TTL_SECONDS }: { env?: Env; now?: number; ttlSeconds?: number } = {}
): Promise<{ token: string; expires: number } | null> {
  const key = secret(env.CARD_TOKEN_KEY)
  if (!key) return null
  const expires = nowSeconds(now) + ttlSeconds
  const payload = new Uint8Array(10)
  const view = new DataView(payload.buffer)
  payload[0] = VERSION
  payload[1] = KIND_CODE[kind]
  writeUint32(view, 2, expires)
  payload.set(crypto.getRandomValues(new Uint8Array(4)), 6)
  return { token: await seal(key, 'card-token', payload), expires }
}

/** What a token opens, or null for a missing, malformed, forged or expired one (or while CARD_TOKEN_KEY is unset). */
export async function readCardToken(token: string | null | undefined, { env = process.env, now = Date.now() }: { env?: Env; now?: number } = {}): Promise<CardToken | null> {
  const key = secret(env.CARD_TOKEN_KEY)
  if (!key) return null
  const payload = await open(key, 'card-token', token)
  if (!payload || payload.length !== 10 || payload[0] !== VERSION) return null
  const kind = CARD_KINDS.find((k) => KIND_CODE[k] === payload[1])
  const expires = new DataView(payload.buffer).getUint32(2)
  if (!kind || expires <= nowSeconds(now)) return null
  return { kind, expires }
}

/**
 * The query strings the printed card and the PDF already carry
 * (`/card?src=card`, `/card?src=pdf`, lib/card.ts cardUrl): those exact two
 * open the printed card (no number), so codes already out there keep working.
 */
const LEGACY_PRINTED_SOURCES = new Set(['card', 'pdf'])

type Query = Record<string, string | string[] | undefined> | URLSearchParams

function one(query: Query, name: string): string | undefined {
  const value = query instanceof URLSearchParams ? (query.get(name) ?? undefined) : query[name]
  return Array.isArray(value) ? undefined : value
}

/**
 * Which card a request to /card (or its contact file) may see, from its query:
 * a valid `k` token, or one of the two legacy printed links with no other
 * parameter. Null means redirect home.
 */
export async function cardAccess(query: Query, options: { env?: Env; now?: number } = {}): Promise<CardKind | null> {
  const names = query instanceof URLSearchParams ? [...query.keys()] : Object.keys(query).filter((name) => query[name] !== undefined)
  const k = one(query, 'k')
  if (k !== undefined) return (await readCardToken(k, options))?.kind ?? null
  const src = one(query, 'src')
  if (names.length === 1 && src !== undefined && LEGACY_PRINTED_SOURCES.has(src)) return 'printed'
  return null
}

/** A session for the card app, good for sessionTtlSeconds(); null while CARD_SESSION_KEY is unset. */
export async function mintSession({ env = process.env, now = Date.now() }: { env?: Env; now?: number } = {}): Promise<{ value: string; maxAge: number } | null> {
  const key = secret(env.CARD_SESSION_KEY)
  if (!key) return null
  const ttl = sessionTtlSeconds(env)
  const payload = new Uint8Array(5)
  payload[0] = VERSION
  writeUint32(new DataView(payload.buffer), 1, nowSeconds(now) + ttl)
  return { value: await seal(key, 'card-session', payload), maxAge: ttl }
}

/**
 * Whether a session cookie's value is genuine and unexpired. A session with
 * more time left than the length in force is refused too, so shortening it
 * (CARD_SESSION_TTL_SECONDS) also ends the longer sessions already given out.
 */
export async function validSession(value: string | null | undefined, { env = process.env, now = Date.now() }: { env?: Env; now?: number } = {}): Promise<boolean> {
  const key = secret(env.CARD_SESSION_KEY)
  if (!key) return false
  const payload = await open(key, 'card-session', value)
  if (!payload || payload.length !== 5 || payload[0] !== VERSION) return false
  const left = new DataView(payload.buffer).getUint32(1) - nowSeconds(now)
  return left > 0 && left <= sessionTtlSeconds(env)
}

/** A short-lived signed value (the passkey ceremony's challenge), so the server keeps no state between its two steps. */
export async function sealShortLived(text: string, ttlSeconds: number, { env = process.env, now = Date.now() }: { env?: Env; now?: number } = {}): Promise<string | null> {
  const key = secret(env.CARD_SESSION_KEY)
  if (!key) return null
  const body = encoder.encode(text)
  const payload = new Uint8Array(4 + body.length)
  writeUint32(new DataView(payload.buffer), 0, nowSeconds(now) + ttlSeconds)
  payload.set(body, 4)
  return seal(key, 'card-challenge', payload)
}

export async function openShortLived(sealed: string | null | undefined, { env = process.env, now = Date.now() }: { env?: Env; now?: number } = {}): Promise<string | null> {
  const key = secret(env.CARD_SESSION_KEY)
  if (!key) return null
  const payload = await open(key, 'card-challenge', sealed)
  if (!payload || payload.length < 4 || new DataView(payload.buffer).getUint32(0) <= nowSeconds(now)) return null
  return new TextDecoder().decode(payload.slice(4))
}

/** Whether `given` is the enrollment code (CARD_ENROLL_CODE); always false while it is unset. */
export async function isEnrollCode(given: unknown, { env = process.env }: { env?: Env } = {}): Promise<boolean> {
  const code = secret(env.CARD_ENROLL_CODE)
  if (!code || typeof given !== 'string' || given.length > 512) return false
  // Compared as HMACs, so the comparison time says nothing about the code.
  const salt = 'card-enroll'
  // Typed on a phone: case, spaces and dashes don't count (a 20-character code
  // keeps about 100 bits without case), so a capitalized first letter still works.
  const plain = (s: string) => s.replace(/[\s-]+/g, '').toLowerCase()
  const [a, b] = await Promise.all([hmac(salt + code, 'card-challenge', encoder.encode(plain(given))), hmac(salt + code, 'card-challenge', encoder.encode(plain(code)))])
  return sameBytes(a, b)
}
