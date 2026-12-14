import { describe, expect, it, vi } from 'vitest'

vi.mock('server-only', () => ({}))

import { NextRequest } from 'next/server'
import { CARD } from '@/lib/card'
import { e164, phoneFor } from '@/lib/card-phone'
import { mintCardToken } from '@/lib/card-token'
import { GET as contactFile } from '@/app/card/nathan-watkins.vcf/route'

// Fake numbers from the 555-01xx range set aside for fiction.
const BUSINESS = '+15555550100'
const PERSONAL = '+15555550199'
const ENV = { CARD_PHONE_BUSINESS: BUSINESS, CARD_PHONE_PERSONAL: PERSONAL, CARD_TOKEN_KEY: 'unit-card-token-key-0123' }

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

describe('phoneFor', () => {
  it('gives each kind its own number, and the printed card none', () => {
    expect(phoneFor('business', ENV)).toBe(BUSINESS)
    expect(phoneFor('personal', ENV)).toBe(PERSONAL)
    expect(phoneFor('printed', ENV)).toBeUndefined()
    expect(phoneFor('business', {})).toBeUndefined()
  })

  it('reads the secrets its brand names, so a second brand is only a second config', () => {
    const other = { ...CARD, brand: { ...CARD.brand, phoneSecrets: { business: 'OTHER_BUSINESS', personal: 'OTHER_PERSONAL' } } }
    const env = { ...ENV, OTHER_BUSINESS: '+15555550142', OTHER_PERSONAL: '+15555550143' }
    expect(phoneFor('business', env, other)).toBe('+15555550142')
    expect(phoneFor('personal', env, other)).toBe('+15555550143')
    expect(phoneFor('printed', env, other)).toBeUndefined()
  })
})

describe('the contact file', () => {
  const stub = () => {
    for (const [key, value] of Object.entries(ENV)) vi.stubEnv(key, value)
  }
  const get = (query: string) => contactFile(new NextRequest(`https://n8builds.dev/card/nathan-watkins.vcf${query}`))
  const tokenFor = async (kind: 'business' | 'personal' | 'printed') => (await mintCardToken(kind, { env: ENV }))!.token

  it('goes home without a token, with a bad one, or with a link that was never printed', async () => {
    stub()
    for (const query of ['', '?k=nope', '?src=phone', '?src=link']) {
      const response = await get(query)
      expect(response.status, query).toBe(307)
      expect(response.headers.get('location')).toBe('https://n8builds.dev/')
    }
  })

  it('carries the number of its token’s kind, and only that one, never cached', async () => {
    stub()
    const business = await get(`?k=${await tokenFor('business')}`)
    expect(business.headers.get('cache-control')).toBe('private, no-store')
    const businessText = await business.text()
    expect(businessText).toContain(`\r\nTEL;TYPE=CELL,VOICE:${BUSINESS}\r\n`)
    expect(businessText).not.toContain(PERSONAL)

    const personalText = await (await get(`?k=${await tokenFor('personal')}`)).text()
    expect(personalText).toContain(`\r\nTEL;TYPE=CELL,VOICE:${PERSONAL}\r\n`)
    expect(personalText).not.toContain(BUSINESS)
  })

  it('has no number for the printed card, by token or by its printed link', async () => {
    stub()
    for (const query of [`?k=${await tokenFor('printed')}`, '?src=card', '?src=pdf']) {
      const text = await (await get(query)).text()
      expect(text, query).toContain('\r\nFN:Nathan Watkins\r\n')
      expect(text, query).not.toContain('TEL')
    }
  })
})
