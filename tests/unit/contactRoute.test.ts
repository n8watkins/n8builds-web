import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'

const checkRateLimit = vi.fn()
const verifyTurnstile = vi.fn()
const sendContactEmails = vi.fn()
const sendQuoteEmail = vi.fn()

vi.mock('@/lib/security/rateLimiter', () => ({
  checkRateLimit: (...args: unknown[]) => checkRateLimit(...args),
  getClientIp: () => '1.2.3.4',
  rateLimitIpKey: (ip: string) => `key:${ip}`,
  recipientKey: (email: string) => `hash:${email}`,
}))
vi.mock('@/lib/security/turnstile', () => ({
  verifyTurnstile: (...args: unknown[]) => verifyTurnstile(...args),
}))
vi.mock('@/lib/email/sender', () => ({
  sendContactEmails: (...args: unknown[]) => sendContactEmails(...args),
}))
vi.mock('@/lib/email/quote', () => ({
  sendQuoteEmail: (...args: unknown[]) => sendQuoteEmail(...args),
}))
// after() needs a live request scope: run its callback at once instead.
const afterCallbacks: (() => unknown)[] = []
vi.mock('next/server', async (importOriginal) => ({
  ...(await importOriginal<typeof import('next/server')>()),
  after: (fn: () => unknown) => afterCallbacks.push(fn),
}))
const countContactSent = vi.fn(async () => {})
let store: object | null = {}
vi.mock('@/lib/db', () => ({ analyticsDb: async () => store }))
vi.mock('@/lib/analyticsStore', () => ({
  countContactSent: (...args: unknown[]) => countContactSent(...(args as [])),
}))
vi.mock('@/lib/logger', () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() },
}))

const { OPTIONS, POST } = await import('@/app/api/contact/route')

const validForm = {
  name: 'John Doe',
  email: 'john.doe@example.com',
  topic: 'A new website',
  message: 'This is a test message that is longer than 10 characters.',
  turnstile: 'token',
  honeypot: '',
}

async function post(body: unknown, contentType = 'application/json', extraHeaders: Record<string, string> = {}) {
  const response = await POST(
    new NextRequest('http://localhost/api/contact', {
      method: 'POST',
      body: JSON.stringify(body),
      headers: { 'content-type': contentType, ...extraHeaders },
    })
  )
  return { status: response.status, json: await response.json() }
}

beforeEach(() => {
  checkRateLimit.mockReset().mockResolvedValue({ allowed: true })
  verifyTurnstile.mockReset().mockResolvedValue(true)
  sendContactEmails.mockReset().mockResolvedValue({ success: true })
  sendQuoteEmail.mockReset().mockResolvedValue({ success: true })
  countContactSent.mockClear()
  afterCallbacks.length = 0
  store = {}
})

describe('POST /api/contact', () => {
  it('sends a valid submission after every check passes', async () => {
    expect(await post(validForm)).toEqual({ status: 200, json: { message: 'Message sent successfully!' } })
    expect(checkRateLimit.mock.calls).toEqual([
      ['ip', 'key:1.2.3.4'],
      ['global', 'all'],
      ['recipient', 'hash:john.doe@example.com'],
    ])
    expect(verifyTurnstile).toHaveBeenCalledWith('token', '1.2.3.4', undefined)
    // No geo header (local, tests): the template leaves the country row out.
    expect(sendContactEmails).toHaveBeenCalledWith(expect.objectContaining({ email: 'john.doe@example.com' }), {
      autoReply: true,
      country: 'XX',
      source: 'site',
    })
  })

  it('accepts and ignores a subject sent by an older cached page', async () => {
    expect((await post({ ...validForm, subject: 'consulting' })).status).toBe(200)
    expect(sendContactEmails.mock.calls[0][0]).not.toHaveProperty('subject')
  })

  it('passes a typed topic on, trimmed', async () => {
    expect((await post({ ...validForm, topic: '  A new website  ' })).status).toBe(200)
    expect(sendContactEmails.mock.calls[0][0]).toMatchObject({ topic: 'A new website' })
  })

  // Owner, 2026-12-13: "The topic should not be optional in sending a message."
  it('rejects a message with no topic, an empty one or only spaces', async () => {
    const { topic: _omit, ...noTopic } = validForm
    void _omit
    for (const body of [noTopic, { ...validForm, topic: '' }, { ...validForm, topic: '   ' }]) {
      const res = await post(body)
      expect(res.status).toBe(400)
      expect(JSON.stringify(res.json)).toMatch(/topic/i)
    }
    expect(sendContactEmails).not.toHaveBeenCalled()
  })

  it('rejects a topic over 120 characters or with a line break', async () => {
    expect((await post({ ...validForm, topic: 'a'.repeat(121) })).status).toBe(400)
    expect((await post({ ...validForm, topic: 'Hi\nBcc: x@example.com' })).status).toBe(400)
    expect(sendContactEmails).not.toHaveBeenCalled()
  })

  it("passes the sender's country from Cloudflare's geolocation, never the IP", async () => {
    await post(validForm, 'application/json', { 'cf-ipcountry': 'gb' })
    expect(sendContactEmails).toHaveBeenCalledWith(expect.anything(), { autoReply: true, country: 'GB', source: 'site' })
  })

  it('checks Turnstile before any rate limiter, so junk never reaches the counters', async () => {
    verifyTurnstile.mockResolvedValue(false)

    const { status, json } = await post(validForm)
    expect(status).toBe(400)
    expect(json.error).toMatch(/Verification failed/)
    expect(checkRateLimit).not.toHaveBeenCalled()
    expect(sendContactEmails).not.toHaveBeenCalled()
  })

  it('rejects malformed JSON before any rate limiter', async () => {
    const response = await POST(
      new NextRequest('http://localhost/api/contact', {
        method: 'POST',
        body: '{"bad json',
        headers: { 'content-type': 'application/json' },
      })
    )
    expect(response.status).toBe(400)
    expect(checkRateLimit).not.toHaveBeenCalled()
  })

  it('rejects a filled honeypot before Turnstile or any rate limiter', async () => {
    const { status } = await post({ ...validForm, honeypot: 'gotcha' })
    expect(status).toBe(400)
    expect(verifyTurnstile).not.toHaveBeenCalled()
    expect(checkRateLimit).not.toHaveBeenCalled()
  })

  it('rejects a non-JSON content type (cross-site simple form posts)', async () => {
    const { status } = await post(validForm, 'text/plain')
    expect(status).toBe(415)
    expect(verifyTurnstile).not.toHaveBeenCalled()
    expect(sendContactEmails).not.toHaveBeenCalled()
  })

  it('returns 503 with the direct email when the per-IP limiter is unavailable', async () => {
    checkRateLimit.mockResolvedValueOnce({ allowed: false, reason: 'unavailable' })

    const { status, json } = await post(validForm)
    expect(status).toBe(503)
    expect(json.type).toBe('unavailable')
    expect(json.error).toContain('email me directly at contact@n8builds.dev')
    expect(sendContactEmails).not.toHaveBeenCalled()
  })

  it('returns 429 when the per-IP limit is reached', async () => {
    checkRateLimit.mockResolvedValueOnce({ allowed: false, reason: 'limited' })

    const { status, json } = await post(validForm)
    expect(status).toBe(429)
    expect(json.type).toBe('rate_limit')
    expect(sendContactEmails).not.toHaveBeenCalled()
  })

  it('returns 503 when the site-wide limiter is unavailable', async () => {
    checkRateLimit
      .mockResolvedValueOnce({ allowed: true })
      .mockResolvedValueOnce({ allowed: false, reason: 'unavailable' })

    const { status, json } = await post(validForm)
    expect(status).toBe(503)
    expect(json.type).toBe('unavailable')
    expect(sendContactEmails).not.toHaveBeenCalled()
  })

  it('returns 429 when the site-wide daily limit is reached', async () => {
    checkRateLimit
      .mockResolvedValueOnce({ allowed: true })
      .mockResolvedValueOnce({ allowed: false, reason: 'limited' })

    const { status } = await post(validForm)
    expect(status).toBe(429)
    expect(sendContactEmails).not.toHaveBeenCalled()
  })

  it('still notifies the owner but skips the auto-reply once the recipient had one today', async () => {
    checkRateLimit
      .mockResolvedValueOnce({ allowed: true })
      .mockResolvedValueOnce({ allowed: true })
      .mockResolvedValueOnce({ allowed: false, reason: 'limited' })

    const { status } = await post(validForm)
    expect(status).toBe(200)
    expect(sendContactEmails).toHaveBeenCalledWith(expect.anything(), { autoReply: false, country: 'XX', source: 'site' })
  })

  it('returns 500 with the sender error when email delivery fails', async () => {
    sendContactEmails.mockResolvedValue({ success: false, error: 'SMTP down' })

    expect(await post(validForm)).toEqual({ status: 500, json: { error: 'SMTP down' } })
  })

  it("counts a delivered message for the admin's monthly total, after the response", async () => {
    await post(validForm)
    expect(countContactSent).not.toHaveBeenCalled()
    await Promise.all(afterCallbacks.map((fn) => fn()))
    expect(countContactSent).toHaveBeenCalledOnce()
  })

  it("doesn't count a message that failed to send, or when the analytics database isn't set", async () => {
    sendContactEmails.mockResolvedValueOnce({ success: false, error: 'nope' })
    expect((await post(validForm)).status).toBe(500)
    store = null
    expect((await post(validForm)).status).toBe(200)
    await Promise.all(afterCallbacks.map((fn) => fn()))
    expect(countContactSent).not.toHaveBeenCalled()
  })

  describe("from the developer portfolio's form, across sites", () => {
    const origin = 'https://portfolio.n8builds.dev'
    const send = (from: string, body: unknown = validForm) =>
      POST(
        new NextRequest('http://localhost/api/contact', {
          method: 'POST',
          body: JSON.stringify(body),
          headers: { 'content-type': 'application/json', origin: from },
        })
      )

    it('passes the same checks, lets that origin read the answer and marks the topic', async () => {
      const response = await send(origin)
      expect(response.status).toBe(200)
      expect(response.headers.get('access-control-allow-origin')).toBe(origin)
      expect(response.headers.get('vary')).toContain('Origin')
      expect(verifyTurnstile).toHaveBeenCalledWith('token', '1.2.3.4', 'portfolio.n8builds.dev')
      expect(checkRateLimit.mock.calls[0]).toEqual(['ip', 'key:1.2.3.4'])
      expect(sendContactEmails.mock.calls[0][0]).toMatchObject({ topic: '[Portfolio] A new website' })
      expect(sendContactEmails.mock.calls[0][1]).toMatchObject({ source: 'portfolio' })
    })

    it('lets it read a refusal too', async () => {
      checkRateLimit.mockResolvedValueOnce({ allowed: false, reason: 'limited' })
      const response = await send(origin)
      expect(response.status).toBe(429)
      expect(response.headers.get('access-control-allow-origin')).toBe(origin)
    })

    it('gives no other origin any of it', async () => {
      for (const other of ['https://evil.example', 'https://portfolio.n8builds.dev.evil.example', 'http://portfolio.n8builds.dev']) {
        sendContactEmails.mockClear()
        const response = await send(other)
        expect(response.headers.get('access-control-allow-origin')).toBeNull()
        expect(sendContactEmails.mock.calls[0][0]).toMatchObject({ topic: 'A new website' })
        expect(sendContactEmails.mock.calls[0][1]).toMatchObject({ source: 'site' })
      }
    })

    it('answers the preflight for that origin only', () => {
      const preflight = (from: string) =>
        OPTIONS(new NextRequest('http://localhost/api/contact', { method: 'OPTIONS', headers: { origin: from } }))
      const ok = preflight(origin)
      expect(ok.status).toBe(204)
      expect(ok.headers.get('access-control-allow-origin')).toBe(origin)
      expect(ok.headers.get('access-control-allow-headers')).toBe('Content-Type')
      const no = preflight('https://evil.example')
      expect(no.status).toBe(403)
      expect(no.headers.get('access-control-allow-origin')).toBeNull()
    })
  })

  describe('a free site claim (just an email, sent as techforpros-quote)', () => {
    const quote = { kind: 'techforpros-quote', email: 'owner@pools.example.com', turnstile: 'token', honeypot: '' }

    it('emails the owner only, after Turnstile and the per-IP and site-wide limits', async () => {
      expect(await post(quote, 'application/json', { 'cf-ipcountry': 'US' })).toEqual({ status: 200, json: { message: 'Claim sent!' } })
      expect(verifyTurnstile).toHaveBeenCalledWith('token', '1.2.3.4', undefined)
      // No auto-reply, so no per-recipient limit.
      expect(checkRateLimit.mock.calls).toEqual([
        ['ip', 'key:1.2.3.4'],
        ['global', 'all'],
      ])
      expect(sendQuoteEmail).toHaveBeenCalledWith('owner@pools.example.com', { country: 'US' })
      expect(sendContactEmails).not.toHaveBeenCalled()
    })

    it('rejects a bad email, a filled honeypot or a missing token before anything else', async () => {
      for (const body of [
        { ...quote, email: 'not-an-email' },
        { ...quote, honeypot: 'spam' },
        { ...quote, turnstile: '' },
        { ...quote, kind: 'something-else' },
      ]) {
        expect((await post(body)).status).toBe(400)
      }
      expect(verifyTurnstile).not.toHaveBeenCalled()
      expect(checkRateLimit).not.toHaveBeenCalled()
      expect(sendQuoteEmail).not.toHaveBeenCalled()
    })

    it('fails closed on Turnstile and on the limits, like the form', async () => {
      verifyTurnstile.mockResolvedValueOnce(false)
      expect((await post(quote)).status).toBe(400)
      checkRateLimit.mockResolvedValueOnce({ allowed: false, reason: 'limit' })
      expect((await post(quote)).status).toBe(429)
      expect(sendQuoteEmail).not.toHaveBeenCalled()
    })

    it('returns 500 when the email fails, and counts only a delivered one', async () => {
      sendQuoteEmail.mockResolvedValueOnce({ success: false, error: 'Failed to send email. Please try again later.' })
      expect((await post(quote)).status).toBe(500)
      expect(afterCallbacks).toHaveLength(0)
      await post(quote)
      await Promise.all(afterCallbacks.map((fn) => fn()))
      expect(countContactSent).toHaveBeenCalledTimes(1)
    })
  })
})
