/**
 * A stand-in Cloudflare Access signer for tests: an RS256 key pair made on the
 * spot, its public half as a JWK (what `<team>/cdn-cgi/access/certs` lists),
 * and tokens signed with the private half. Used by tests/unit/cloudflareAccess.test.ts
 * and tests/e2e/card-phone.spec.ts.
 */

const RS256 = { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' } as const

const base64Url = (bytes: Uint8Array) => Buffer.from(bytes).toString('base64url')
const jsonPart = (value: unknown) => base64Url(new TextEncoder().encode(JSON.stringify(value)))

export interface AccessSigner {
  kid: string
  publicJwk: JsonWebKey & { kid: string }
  sign: (claims: Record<string, unknown>, header?: Record<string, unknown>) => Promise<string>
}

export async function accessSigner(kid = `test-${crypto.randomUUID()}`): Promise<AccessSigner> {
  const pair = await crypto.subtle.generateKey({ ...RS256, modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]) }, true, ['sign', 'verify'])
  const { kty, n, e } = await crypto.subtle.exportKey('jwk', pair.publicKey)
  return {
    kid,
    publicJwk: { kty, n, e, kid },
    async sign(claims, header = {}) {
      const signed = `${jsonPart({ alg: 'RS256', kid, typ: 'JWT', ...header })}.${jsonPart(claims)}`
      const signature = await crypto.subtle.sign(RS256, pair.privateKey, new TextEncoder().encode(signed))
      return `${signed}.${base64Url(new Uint8Array(signature))}`
    },
  }
}

/** Claims like the ones Access puts in its token, valid for ten minutes from now. */
export function accessClaims(teamDomain: string, aud: string, overrides: Record<string, unknown> = {}) {
  const now = Math.floor(Date.now() / 1000)
  return { aud: [aud], email: 'owner@example.com', iss: teamDomain, iat: now, nbf: now, exp: now + 600, type: 'app', sub: 'test-user', ...overrides }
}
