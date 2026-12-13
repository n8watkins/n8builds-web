import { describe, expect, it, vi } from 'vitest'

vi.mock('server-only', () => ({}))

// The personal route's Access check, mocked: a request "signs in" with the header value 'valid'.
vi.mock('@/lib/cloudflare-access', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/cloudflare-access')>()),
  verifyAccessJwt: vi.fn(async (token: string | null) => token === 'valid'),
}))

import { NextRequest } from 'next/server'
import { businessPhone, e164, personalPhone } from '@/lib/card-phone'
import { GET as businessVcf } from '@/app/card/nathan-watkins.vcf/route'
import { GET as personalVcf } from '@/app/card/show/personal.vcf/route'

// Fake numbers from the 555-01xx range set aside for fiction.
const BUSINESS = '+15555550100'
const PERSONAL = '+15555550199'
const ACCESS = { CF_ACCESS_TEAM_DOMAIN: 'team.cloudflareaccess.com', CF_ACCESS_AUD: 'card-aud' }

describe('e164', () => {
  it('keeps a number in E.164 form, tidying spaces, dashes, dots and brackets', () => {
    expect(e164(BUSINESS)).toBe(BUSINESS)
    expect(e164(' +1 (555) 555-0100\n')).toBe(BUSINESS)
    expect(e164('+1.555.555.0100')).toBe(BUSINESS)
  })

  it('refuses anything else, so a bad secret means no phone rather than a broken one', () => {
    for (const bad of [undefined, '', '5555550100', '+0555', '+1555abc0100', 'tel:+15555550100', '+1234567890123456']) expect(e164(bad), String(bad)).toBeUndefined()
  })
})

describe('the business number', () => {
  it('comes from CARD_PHONE_BUSINESS, and is unset without it', () => {
    expect(businessPhone({ CARD_PHONE_BUSINESS: BUSINESS })).toBe(BUSINESS)
    expect(businessPhone({})).toBeUndefined()
  })

  it('is in the public contact file when the secret is set', async () => {
    vi.stubEnv('CARD_PHONE_BUSINESS', BUSINESS)
    const response = businessVcf()
    expect(response.headers.get('cache-control')).toBe('public, max-age=3600')
    expect(await response.text()).toContain(`\r\nTEL;TYPE=CELL,VOICE:${BUSINESS}\r\n`)
  })

  it('leaves the contact file as it was without the secret', async () => {
    vi.stubEnv('CARD_PHONE_BUSINESS', '')
    expect(await businessVcf().text()).not.toContain('TEL')
  })

  it('never puts the personal number in the public contact file', async () => {
    vi.stubEnv('CARD_PHONE_BUSINESS', BUSINESS)
    vi.stubEnv('CARD_PHONE_PERSONAL', PERSONAL)
    for (const [key, value] of Object.entries(ACCESS)) vi.stubEnv(key, value)
    expect(await businessVcf().text()).not.toContain(PERSONAL)
  })
})

describe('the personal number', () => {
  const signedIn = new Headers({ 'cf-access-jwt-assertion': 'valid' })
  const verify = vi.fn(async (token: string | null) => token === 'valid')

  it('is served only with a valid Access token', async () => {
    const env = { ...ACCESS, CARD_PHONE_PERSONAL: PERSONAL }
    expect(await personalPhone(signedIn, { env, verify })).toBe(PERSONAL)
    expect(await personalPhone(new Headers(), { env, verify })).toBeNull()
    expect(await personalPhone(new Headers({ 'cf-access-jwt-assertion': 'forged' }), { env, verify })).toBeNull()
  })

  it('does not exist while the Access settings or the secret are unset', async () => {
    verify.mockClear()
    expect(await personalPhone(signedIn, { env: { CARD_PHONE_PERSONAL: PERSONAL }, verify })).toBeNull()
    expect(await personalPhone(signedIn, { env: { ...ACCESS, CF_ACCESS_AUD: '' , CARD_PHONE_PERSONAL: PERSONAL }, verify })).toBeNull()
    expect(await personalPhone(signedIn, { env: ACCESS, verify })).toBeNull()
    expect(verify).not.toHaveBeenCalled()
  })

  describe('/card/show/personal.vcf', () => {
    const get = (headers: Record<string, string> = {}) => personalVcf(new NextRequest('https://n8builds.dev/card/show/personal.vcf', { headers }))

    it('is a 404 without a valid Access token, and never cached', async () => {
      vi.stubEnv('CARD_PHONE_PERSONAL', PERSONAL)
      for (const [key, value] of Object.entries(ACCESS)) vi.stubEnv(key, value)
      for (const headers of [{}, { 'cf-access-jwt-assertion': 'forged' }] as Record<string, string>[]) {
        const response = await get(headers)
        expect(response.status).toBe(404)
        expect(response.headers.get('cache-control')).toBe('private, no-store')
        expect(await response.text()).not.toContain(PERSONAL)
      }
    })

    it('is a 404 while Access is not set up, even with a token', async () => {
      vi.stubEnv('CARD_PHONE_PERSONAL', PERSONAL)
      vi.stubEnv('CF_ACCESS_TEAM_DOMAIN', '')
      vi.stubEnv('CF_ACCESS_AUD', '')
      expect((await get({ 'cf-access-jwt-assertion': 'valid' })).status).toBe(404)
    })

    it('is the contact with the personal number for him, kept by no cache', async () => {
      vi.stubEnv('CARD_PHONE_PERSONAL', PERSONAL)
      for (const [key, value] of Object.entries(ACCESS)) vi.stubEnv(key, value)
      const response = await get({ 'cf-access-jwt-assertion': 'valid' })
      expect(response.status).toBe(200)
      expect(response.headers.get('content-type')).toBe('text/vcard; charset=utf-8')
      expect(response.headers.get('cache-control')).toBe('private, no-store')
      const body = await response.text()
      expect(body).toContain(`\r\nTEL;TYPE=CELL,VOICE:${PERSONAL}\r\n`)
      expect(body).toContain('\r\nFN:Nathan Watkins\r\n')
    })
  })
})
