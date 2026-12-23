import { describe, expect, it } from 'vitest'
import {
  CARD_TOKEN_TTL_SECONDS,
  PRINTED_TOKEN_TTL_SECONDS,
  SESSION_TTL_SECONDS,
  cardAccess,
  isEnrollCode,
  mintCardToken,
  mintSession,
  openShortLived,
  readCardToken,
  sealShortLived,
  validSession,
} from '@/lib/card-token'

const env = { CARD_TOKEN_KEY: 'unit-card-token-key-0123', CARD_SESSION_KEY: 'unit-card-session-key-0123', CARD_ENROLL_CODE: 'unit-enroll-code-0123456789' }
const NOW = Date.UTC(2026, 11, 13, 12)
const DAY = 86_400_000

async function token(kind: 'business' | 'personal' | 'printed', options: { now?: number; ttlSeconds?: number } = {}) {
  const minted = await mintCardToken(kind, { env, now: NOW, ...options })
  expect(minted).not.toBeNull()
  return minted!.token
}

describe('card tokens', () => {
  it('say which card they open, and are short enough for a coarse QR code', async () => {
    for (const kind of ['business', 'personal', 'printed'] as const) {
      const t = await token(kind)
      expect(t).toMatch(/^[\w-]+\.[\w-]+$/)
      expect(t.length).toBeLessThanOrEqual(40)
      expect((await readCardToken(t, { env, now: NOW }))?.kind).toBe(kind)
    }
  })

  it('last a week by default, a printed one for years, and differ each time', async () => {
    expect(CARD_TOKEN_TTL_SECONDS).toBe(7 * 86_400)
    const t = await token('business')
    expect(await readCardToken(t, { env, now: NOW + 7 * DAY - 1000 })).not.toBeNull()
    expect(await readCardToken(t, { env, now: NOW + 7 * DAY })).toBeNull()
    expect(PRINTED_TOKEN_TTL_SECONDS).toBeGreaterThan(3 * 365 * 86_400)
    expect(await readCardToken(await token('printed'), { env, now: NOW + 365 * DAY })).not.toBeNull()
    expect(await token('business')).not.toBe(await token('business'))
  })

  it('refuse a forged, altered, truncated or foreign-key token', async () => {
    const t = await token('business')
    const [payload, sig] = t.split('.')
    // One character swapped for another, so it always differs ("AA" at the end was sometimes what the signature had).
    const forged = `${sig[0] === 'A' ? 'B' : 'A'}${sig.slice(1)}`
    expect(await readCardToken(`${payload}.${forged}`, { env, now: NOW })).toBeNull()
    // The same payload with the kind byte changed to personal ("p"), signature kept.
    const bytes = Buffer.from(payload, 'base64url')
    bytes[1] = 0x70
    expect(await readCardToken(`${bytes.toString('base64url')}.${sig}`, { env, now: NOW })).toBeNull()
    expect(await readCardToken(payload, { env, now: NOW })).toBeNull()
    expect(await readCardToken(`${t}.x`, { env, now: NOW })).toBeNull()
    expect(await readCardToken('', { env, now: NOW })).toBeNull()
    expect(await readCardToken(t, { env: { ...env, CARD_TOKEN_KEY: 'another-key-entirely-0123' }, now: NOW })).toBeNull()
  })

  it('are off while the key is unset or too short', async () => {
    expect(await mintCardToken('business', { env: {} })).toBeNull()
    expect(await mintCardToken('business', { env: { CARD_TOKEN_KEY: 'short' } })).toBeNull()
    expect(await readCardToken(await token('business'), { env: {}, now: NOW })).toBeNull()
  })
})

describe('cardAccess (which card a /card request may see)', () => {
  it('follows a valid token', async () => {
    expect(await cardAccess({ k: await token('personal') }, { env, now: NOW })).toBe('personal')
    expect(await cardAccess(new URLSearchParams({ k: await token('business') }), { env, now: NOW })).toBe('business')
  })

  it('opens the printed card for exactly the two links already printed (?src=card, ?src=pdf)', async () => {
    expect(await cardAccess({ src: 'card' }, { env })).toBe('printed')
    expect(await cardAccess({ src: 'pdf' }, { env })).toBe('printed')
    expect(await cardAccess(new URLSearchParams('src=card'), { env })).toBe('printed')
    for (const query of [{ src: 'phone' }, { src: 'link' }, { src: 'card', x: '1' }, { src: ['card', 'pdf'] }]) expect(await cardAccess(query, { env }), JSON.stringify(query)).toBeNull()
  })

  it('refuses no token, a bad one and an expired one, even beside ?src=card', async () => {
    expect(await cardAccess({}, { env })).toBeNull()
    expect(await cardAccess({ k: 'nope' }, { env })).toBeNull()
    expect(await cardAccess({ k: await token('business', { ttlSeconds: 60 }) }, { env, now: NOW + 120_000 })).toBeNull()
    expect(await cardAccess({ k: 'nope', src: 'card' }, { env })).toBeNull()
  })
})

describe('the card app session', () => {
  it('lasts 30 days and is signed with its own key', async () => {
    const session = await mintSession({ env, now: NOW })
    expect(session?.maxAge).toBe(SESSION_TTL_SECONDS)
    expect(SESSION_TTL_SECONDS).toBe(30 * 86_400)
    expect(await validSession(session!.value, { env, now: NOW + 29 * DAY })).toBe(true)
    expect(await validSession(session!.value, { env, now: NOW + 30 * DAY })).toBe(false)
    expect(await validSession(session!.value, { env: { ...env, CARD_SESSION_KEY: 'rotated-session-key-0123' }, now: NOW })).toBe(false)
  })

  it('can be shortened by CARD_SESSION_TTL_SECONDS, which also ends longer sessions', async () => {
    const short = { ...env, CARD_SESSION_TTL_SECONDS: '120' }
    const session = await mintSession({ env: short, now: NOW })
    expect(session?.maxAge).toBe(120)
    expect(await validSession(session!.value, { env: short, now: NOW + 119_000 })).toBe(true)
    expect(await validSession(session!.value, { env: short, now: NOW + 120_000 })).toBe(false)
    const long = (await mintSession({ env, now: NOW }))!.value
    expect(await validSession(long, { env: short, now: NOW })).toBe(false)
    // Out of range or not a whole number: the 30 days stand.
    for (const value of ['30', '0', '-5', '1.5', 'two', String(SESSION_TTL_SECONDS + 1), '']) {
      expect((await mintSession({ env: { ...env, CARD_SESSION_TTL_SECONDS: value }, now: NOW }))?.maxAge).toBe(SESSION_TTL_SECONDS)
    }
  })

  it('cannot be passed off as a card token, or the other way round', async () => {
    const session = (await mintSession({ env: { ...env, CARD_SESSION_KEY: env.CARD_TOKEN_KEY }, now: NOW }))!.value
    expect(await readCardToken(session, { env, now: NOW })).toBeNull()
    expect(await validSession(await token('business'), { env: { ...env, CARD_SESSION_KEY: env.CARD_TOKEN_KEY }, now: NOW })).toBe(false)
  })

  it('is off while CARD_SESSION_KEY is unset', async () => {
    expect(await mintSession({ env: {} })).toBeNull()
    expect(await validSession('anything', { env: {} })).toBe(false)
  })

  it('carries the passkey challenge for five minutes', async () => {
    const sealed = await sealShortLived('login:abc', 300, { env, now: NOW })
    expect(await openShortLived(sealed, { env, now: NOW + 299_000 })).toBe('login:abc')
    expect(await openShortLived(sealed, { env, now: NOW + 300_000 })).toBeNull()
    expect(await openShortLived(`${sealed}x`, { env, now: NOW })).toBeNull()
  })
})

describe('the enrollment code', () => {
  it('must match CARD_ENROLL_CODE, and nothing passes while it is unset', async () => {
    expect(await isEnrollCode(env.CARD_ENROLL_CODE, { env })).toBe(true)
    expect(await isEnrollCode(` ${env.CARD_ENROLL_CODE}\n`, { env })).toBe(true)
    // Typed on a phone: case, spaces and dashes don't count.
    expect(await isEnrollCode(env.CARD_ENROLL_CODE.toUpperCase(), { env })).toBe(true)
    expect(await isEnrollCode(env.CARD_ENROLL_CODE.replace(/(.{4})/g, '$1 '), { env })).toBe(true)
    expect(await isEnrollCode('unit-enroll-code-012345678', { env })).toBe(false)
    expect(await isEnrollCode('', { env })).toBe(false)
    expect(await isEnrollCode(undefined, { env })).toBe(false)
    expect(await isEnrollCode(env.CARD_ENROLL_CODE, { env: {} })).toBe(false)
  })
})
