import { NextRequest, NextResponse } from 'next/server'
import { isContactTestMode } from '@/lib/security/testMode'

export const dynamic = 'force-dynamic'

/**
 * A stand-in for a Cloudflare Access team's key list, for the E2E suite only.
 * The suite sets CF_ACCESS_TEAM_DOMAIN to `<test server>/api/test/access`, so
 * lib/cloudflare-access.ts fetches the keys from here: POST adds a public key
 * the spec made (it keeps the private half and signs its own tokens), GET lists
 * them like `<team>/cdn-cgi/access/certs` does. Only in CONTACT_TEST_MODE,
 * which a deployed Worker always ignores: everywhere else it is a 404.
 */

const KEYS = Symbol.for('n8builds.testAccessKeys')
type Store = { [KEYS]?: JsonWebKey[] }

function keys(): JsonWebKey[] {
  const store = globalThis as Store
  store[KEYS] ??= []
  return store[KEYS]
}

export function GET() {
  if (!isContactTestMode()) return new NextResponse(null, { status: 404 })
  return NextResponse.json({ keys: keys() }, { headers: { 'Cache-Control': 'no-store' } })
}

export async function POST(request: NextRequest) {
  if (!isContactTestMode()) return new NextResponse(null, { status: 404 })
  const key = (await request.json()) as JsonWebKey & { kid?: unknown }
  if (key?.kty !== 'RSA' || typeof key.n !== 'string' || typeof key.e !== 'string' || typeof key.kid !== 'string') {
    return NextResponse.json({ error: 'Expected a public RSA JWK with a kid.' }, { status: 400 })
  }
  keys().push({ kty: key.kty, n: key.n, e: key.e, kid: key.kid } as JsonWebKey)
  return NextResponse.json({ ok: true }, { headers: { 'Cache-Control': 'no-store' } })
}
