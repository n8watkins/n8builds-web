import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('server-only', () => ({}))

import { accessConfig, clearAccessKeyCache, verifyAccessJwt } from '@/lib/cloudflare-access'
import { accessClaims, accessSigner, type AccessSigner } from '@/tests/e2e/access-token'

const config = { teamDomain: 'https://team.cloudflareaccess.com', aud: 'card-aud' }

describe('accessConfig', () => {
  it('is null until both the team and the AUD are set, which keeps the feature off', () => {
    expect(accessConfig({})).toBeNull()
    expect(accessConfig({ CF_ACCESS_TEAM_DOMAIN: 'team.cloudflareaccess.com' })).toBeNull()
    expect(accessConfig({ CF_ACCESS_AUD: 'card-aud' })).toBeNull()
  })

  it('takes the team with or without https://, and drops a trailing slash', () => {
    expect(accessConfig({ CF_ACCESS_TEAM_DOMAIN: 'team.cloudflareaccess.com', CF_ACCESS_AUD: ' card-aud ' })).toEqual(config)
    expect(accessConfig({ CF_ACCESS_TEAM_DOMAIN: 'https://team.cloudflareaccess.com/', CF_ACCESS_AUD: 'card-aud' })).toEqual(config)
  })

  it('refuses a plain http team outside test mode', () => {
    vi.stubEnv('CONTACT_TEST_MODE', '')
    expect(accessConfig({ CF_ACCESS_TEAM_DOMAIN: 'http://localhost:3771/api/test/access', CF_ACCESS_AUD: 'a' })).toBeNull()
    vi.stubEnv('CONTACT_TEST_MODE', '1')
    vi.stubEnv('APP_ENV', '')
    expect(accessConfig({ CF_ACCESS_TEAM_DOMAIN: 'http://localhost:3771/api/test/access', CF_ACCESS_AUD: 'a' })?.teamDomain).toBe(
      'http://localhost:3771/api/test/access'
    )
    // A deployed Worker (APP_ENV set) ignores test mode.
    vi.stubEnv('APP_ENV', 'production')
    expect(accessConfig({ CF_ACCESS_TEAM_DOMAIN: 'http://localhost:3771/api/test/access', CF_ACCESS_AUD: 'a' })).toBeNull()
  })
})

describe('verifyAccessJwt', () => {
  let signer: AccessSigner
  let fetchImpl: ReturnType<typeof vi.fn<(url: string) => Promise<Response>>>

  beforeEach(async () => {
    clearAccessKeyCache()
    signer = await accessSigner()
    fetchImpl = vi.fn(async () => Response.json({ keys: [signer.publicJwk] }))
  })

  const verify = (token: string | null) => verifyAccessJwt(token, config, { fetchImpl })

  it("accepts a token signed by the team's key, for this application, unexpired", async () => {
    expect(await verify(await signer.sign(accessClaims(config.teamDomain, config.aud)))).toBe(true)
    expect(fetchImpl).toHaveBeenCalledWith('https://team.cloudflareaccess.com/cdn-cgi/access/certs')
  })

  it('accepts aud as a plain string too', async () => {
    expect(await verify(await signer.sign(accessClaims(config.teamDomain, config.aud, { aud: config.aud })))).toBe(true)
  })

  it('refuses a missing or malformed token without fetching the keys', async () => {
    expect(await verify(null)).toBe(false)
    expect(await verify('')).toBe(false)
    expect(await verify('not-a-jwt')).toBe(false)
    expect(await verify('a.b.c')).toBe(false)
    expect(fetchImpl).not.toHaveBeenCalled()
  })

  it('refuses another application, another team, and an expired or not yet valid token', async () => {
    const now = Math.floor(Date.now() / 1000)
    expect(await verify(await signer.sign(accessClaims(config.teamDomain, 'other-aud')))).toBe(false)
    expect(await verify(await signer.sign(accessClaims('https://evil.cloudflareaccess.com', config.aud)))).toBe(false)
    expect(await verify(await signer.sign(accessClaims(config.teamDomain, config.aud, { exp: now - 120 })))).toBe(false)
    expect(await verify(await signer.sign(accessClaims(config.teamDomain, config.aud, { exp: undefined })))).toBe(false)
    expect(await verify(await signer.sign(accessClaims(config.teamDomain, config.aud, { nbf: now + 600 })))).toBe(false)
  })

  it('refuses a token signed by any other key, even with a known key id', async () => {
    const stranger = await accessSigner(signer.kid)
    expect(await verify(await stranger.sign(accessClaims(config.teamDomain, config.aud)))).toBe(false)
  })

  it('refuses alg none, HS256 and a tampered payload', async () => {
    const good = await signer.sign(accessClaims(config.teamDomain, config.aud))
    const [header, , signature] = good.split('.')
    const forged = Buffer.from(JSON.stringify(accessClaims(config.teamDomain, config.aud, { email: 'someone@else.com' }))).toString('base64url')
    expect(await verify(`${header}.${forged}.${signature}`)).toBe(false)
    expect(await verify(await signer.sign(accessClaims(config.teamDomain, config.aud), { alg: 'none' }))).toBe(false)
    expect(await verify(await signer.sign(accessClaims(config.teamDomain, config.aud), { alg: 'HS256' }))).toBe(false)
  })

  it('fetches the keys again for an unknown key id (rotation), and fails closed when they are unreachable', async () => {
    const rotated = await accessSigner()
    expect(await verify(await signer.sign(accessClaims(config.teamDomain, config.aud)))).toBe(true)
    fetchImpl.mockImplementation(async () => Response.json({ keys: [signer.publicJwk, rotated.publicJwk] }))
    // The refetch for an unknown kid waits 10 seconds after the last fetch (outside test mode).
    vi.stubEnv('CONTACT_TEST_MODE', '1')
    vi.stubEnv('APP_ENV', '')
    expect(await verify(await rotated.sign(accessClaims(config.teamDomain, config.aud)))).toBe(true)
    clearAccessKeyCache()
    fetchImpl.mockImplementation(async () => new Response('down', { status: 502 }))
    expect(await verify(await signer.sign(accessClaims(config.teamDomain, config.aud)))).toBe(false)
  })
})
