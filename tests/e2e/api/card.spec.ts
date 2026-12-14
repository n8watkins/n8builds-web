import { test, expect, type APIRequestContext } from '@playwright/test'
import { E2E_CARD_ENV, E2E_CARD_PHONES } from '../../e2e-env'
import { mintCardToken } from '../../../lib/card-token'

/**
 * The networking card's endpoints, against a production build in
 * CONTACT_TEST_MODE (no email is sent; Turnstile's always-pass test secret
 * accepts any token): the contact file, and "Send me yours" (/api/card).
 */

function uniqueIp(): string {
  const octet = () => Math.floor(Math.random() * 256)
  return `10.${octet()}.${octet()}.${octet()}`
}

const valid = (overrides: Record<string, unknown> = {}) => ({
  name: 'Ada Lovelace',
  email: 'ada@example.com',
  note: 'We met at the meetup.',
  source: 'phone',
  turnstile: 'XXXX.DUMMY.TOKEN.XXXX',
  honeypot: '',
  ...overrides,
})

const post = (request: APIRequestContext, data: unknown, ip = uniqueIp()) =>
  request.post('/api/card', { headers: { 'x-real-ip': ip }, data })

test('the contact file is a vCard 3.0 attachment', async ({ request }) => {
  // A business-kind card token (lib/card-token.ts), signed with the test server's fake key.
  const k = (await mintCardToken('business', { env: E2E_CARD_ENV }))!.token
  const response = await request.get(`/card/nathan-watkins.vcf?k=${k}`)
  expect(response.status()).toBe(200)
  expect(response.headers()['content-type']).toBe('text/vcard; charset=utf-8')
  expect(response.headers()['content-disposition']).toBe('attachment; filename="nathan-watkins.vcf"')
  const body = await response.text()
  expect(body).toMatch(/^BEGIN:VCARD\r\nVERSION:3\.0\r\n/)
  expect(body).toContain('\r\nFN:Nathan Watkins\r\n')
  expect(body).toContain('\r\nEMAIL;TYPE=INTERNET,WORK:nate@n8builds.dev\r\n')
  // The test server's fake n8builds number (CARD_PHONE_BUSINESS); never the personal one.
  expect(body).toContain(`\r\nTEL;TYPE=CELL,VOICE:${E2E_CARD_PHONES.business}\r\n`)
  expect(body).not.toContain(E2E_CARD_PHONES.personal)
})

test('the card pages are kept out of search', async ({ request }) => {
  for (const path of ['/card?src=card', '/card/show']) {
    const html = await (await request.get(path)).text()
    expect(html, path).toContain('<meta name="robots" content="noindex, nofollow"/>')
  }
  const sitemap = await (await request.get('/sitemap.xml')).text()
  expect(sitemap).not.toContain('/card')
})

test.describe('Send me yours', () => {
  test('sends an email address, a phone number or both', async ({ request }) => {
    expect((await post(request, valid())).status()).toBe(200)
    expect((await post(request, valid({ email: '', phone: '+1 (555) 010-0000', note: '', source: undefined }))).status()).toBe(200)
    expect((await post(request, valid({ phone: '+1 (555) 010-0000' }))).status()).toBe(200)
  })

  test('refuses a missing way to reach them, a filled honeypot and a non-JSON post', async ({ request }) => {
    expect((await post(request, valid({ email: '' }))).status()).toBe(400)
    expect((await post(request, valid({ email: 'soon' }))).status()).toBe(400)
    expect((await post(request, valid({ honeypot: 'bot' }))).status()).toBe(400)
    const form = await request.post('/api/card', { headers: { 'x-real-ip': uniqueIp() }, form: { name: 'Ada Lovelace' } })
    expect(form.status()).toBe(415)
  })

  test('shares the contact form limit of 5 an hour per address', async ({ request }) => {
    const ip = uniqueIp()
    for (let i = 1; i <= 5; i++) expect((await post(request, valid(), ip)).status(), `request ${i}`).toBe(200)
    expect((await post(request, valid(), ip)).status()).toBe(429)
  })
})
