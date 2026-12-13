import 'server-only'
import { isContactTestMode } from '@/lib/security/testMode'

/**
 * Checks the token Cloudflare Access puts on every request it lets through
 * (the `Cf-Access-Jwt-Assertion` header), as Cloudflare's docs ask an origin
 * to do: an RS256 signature by one of the team's current keys
 * (`<team>/cdn-cgi/access/certs`), the team as issuer, the application's AUD
 * tag in `aud`, and an unexpired `exp`. With WebCrypto only, so it runs the
 * same on the Worker and under `next start`.
 *
 * Access itself keeps everyone but the owner out; this is the second lock, so
 * a path left out of the Access application, or a request that reaches the
 * Worker some other way, still gets nothing.
 */

export const ACCESS_JWT_HEADER = 'cf-access-jwt-assertion'

export interface AccessConfig {
  /** The team's origin, `https://<team>.cloudflareaccess.com`, no trailing slash. */
  teamDomain: string
  /** The Access application's Application Audience (AUD) tag. */
  aud: string
}

/**
 * The Access settings from the environment (`CF_ACCESS_TEAM_DOMAIN`,
 * `CF_ACCESS_AUD`), or null when either is missing, which turns every
 * feature behind Access off. The team may be given with or without
 * `https://`; plain http is refused except in test mode, where the E2E suite
 * serves its own keys (app/api/test/access).
 */
export function accessConfig(env: Record<string, string | undefined> = process.env): AccessConfig | null {
  const rawTeam = env.CF_ACCESS_TEAM_DOMAIN?.trim()
  const aud = env.CF_ACCESS_AUD?.trim()
  if (!rawTeam || !aud) return null
  const teamDomain = (/^https?:\/\//i.test(rawTeam) ? rawTeam : `https://${rawTeam}`).replace(/\/+$/, '')
  if (!teamDomain.startsWith('https://') && !isContactTestMode()) return null
  return { teamDomain, aud }
}

type Jwk = JsonWebKey & { kid?: string }
type Fetch = (url: string) => Promise<Response>

interface KeySet {
  keys: Jwk[]
  fetchedAt: number
}

// One copy of each team's keys per isolate; Cloudflare rotates them every six weeks.
const KEYS_TTL_MS = 60 * 60 * 1000
// An unknown key id fetches the keys again, at most this often (none in test mode).
const REFETCH_MS = 10 * 1000
// Clock skew allowed on exp and nbf.
const LEEWAY_S = 30

const cache = new Map<string, KeySet>()

async function teamKeys(teamDomain: string, fetchImpl: Fetch, force: boolean): Promise<Jwk[]> {
  const cached = cache.get(teamDomain)
  const age = cached ? Date.now() - cached.fetchedAt : Infinity
  const minAge = force ? (isContactTestMode() ? 0 : REFETCH_MS) : KEYS_TTL_MS
  if (cached && age < minAge) return cached.keys
  const response = await fetchImpl(`${teamDomain}/cdn-cgi/access/certs`)
  if (!response.ok) throw new Error(`Access certs answered ${response.status}`)
  const body = (await response.json()) as { keys?: Jwk[] }
  const keys = Array.isArray(body.keys) ? body.keys : []
  cache.set(teamDomain, { keys, fetchedAt: Date.now() })
  return keys
}

/** Empties the key cache (tests). */
export function clearAccessKeyCache() {
  cache.clear()
}

function base64UrlBytes(part: string): Uint8Array<ArrayBuffer> {
  const base64 = part.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(part.length / 4) * 4, '=')
  const binary = atob(base64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return bytes
}

function base64UrlJson(part: string): Record<string, unknown> | null {
  try {
    const value: unknown = JSON.parse(new TextDecoder().decode(base64UrlBytes(part)))
    return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : null
  } catch {
    return null
  }
}

const RS256 = { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' } as const

/**
 * Whether `token` is a valid Access token for this application. Any doubt
 * (malformed, wrong algorithm, unknown key, bad signature, wrong issuer or
 * audience, expired, the keys unreachable) is a no.
 */
export async function verifyAccessJwt(
  token: string | null | undefined,
  config: AccessConfig,
  { fetchImpl = fetch, now = Date.now() }: { fetchImpl?: Fetch; now?: number } = {}
): Promise<boolean> {
  if (!token) return false
  const parts = token.split('.')
  if (parts.length !== 3 || parts.some((p) => !/^[\w-]+$/.test(p))) return false
  const [rawHeader, rawPayload, rawSignature] = parts
  const header = base64UrlJson(rawHeader)
  const payload = base64UrlJson(rawPayload)
  if (!header || !payload || header.alg !== 'RS256' || typeof header.kid !== 'string') return false

  const seconds = Math.floor(now / 1000)
  if (payload.iss !== config.teamDomain) return false
  const aud = Array.isArray(payload.aud) ? payload.aud : [payload.aud]
  if (!aud.includes(config.aud)) return false
  if (typeof payload.exp !== 'number' || payload.exp + LEEWAY_S <= seconds) return false
  if (payload.nbf !== undefined && (typeof payload.nbf !== 'number' || payload.nbf - LEEWAY_S > seconds)) return false

  try {
    let keys = await teamKeys(config.teamDomain, fetchImpl, false)
    let jwk = keys.find((k) => k.kid === header.kid)
    if (!jwk) {
      keys = await teamKeys(config.teamDomain, fetchImpl, true)
      jwk = keys.find((k) => k.kid === header.kid)
    }
    if (!jwk || jwk.kty !== 'RSA') return false
    const { kty, n, e } = jwk
    const key = await crypto.subtle.importKey('jwk', { kty, n, e, alg: 'RS256', ext: true }, RS256, false, ['verify'])
    const signed = new TextEncoder().encode(`${rawHeader}.${rawPayload}`)
    return await crypto.subtle.verify(RS256, key, base64UrlBytes(rawSignature), signed)
  } catch {
    return false
  }
}
