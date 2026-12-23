import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import * as Sentry from '@sentry/node'
import type { ErrorEvent } from '@sentry/nextjs'
import { KitError } from '@/lib/newsletter/kit'
import { EmailRefusedError } from '@/lib/email/refused'
import { dataCollection } from '@/lib/sentry-data-collection'
import { hasPrivateCode, scrubEvent, scrubSpan, stripCodes, withoutCodes } from '@/lib/sentry-scrub'

const event = (request: ErrorEvent['request'], rest: Partial<ErrorEvent> = {}) => ({ type: undefined, request, ...rest }) as ErrorEvent

describe('scrubEvent', () => {
  it.each(['/api/contact', '/api/card', '/api/newsletter', '/api/waitlist/confirm', '/api/card/passkey/login', '/blog'])(
    'drops the body, cookies and credentials of a request to %s',
    (path) => {
      const headers = { Cookie: 'n8_card=1', authorization: 'Bearer x', 'user-agent': 'Firefox' }
      const { request } = scrubEvent(event({ url: `https://n8builds.dev${path}`, data: '{"email":"a@b.co"}', cookies: { a: '1' }, headers }))
      expect(request).toEqual({ url: `https://n8builds.dev${path}`, headers: { 'user-agent': 'Firefox' } })
    }
  )

  it('takes the private codes out of every address in an event', () => {
    const scrubbed = scrubEvent(
      event(
        { url: 'https://n8builds.dev/card?k=SECRET&src=qr', query_string: 'k=SECRET&src=qr', headers: { referer: 'https://n8builds.dev/upcoming/leave?t=SECRET' } },
        {
          message: 'failed at https://n8builds.dev/card?src=qr&k=SECRET',
          transaction: '/card?k=SECRET',
          breadcrumbs: [{ data: { from: '/card?k=SECRET', to: '/upcoming/confirm?t=SECRET#top' } }],
          contexts: { trace: { trace_id: 'a', span_id: 'b', data: { next: '/login?next=%2Fcard%3Fk%3DSECRET%26src%3Dqr' } } },
        }
      )
    )
    expect(JSON.stringify(scrubbed)).not.toContain('SECRET')
    expect(scrubbed.request?.url).toBe('https://n8builds.dev/card?k=[removed]&src=qr')
    expect(scrubbed.breadcrumbs?.[0].data?.to).toBe('/upcoming/confirm?t=[removed]#top')
    // The original is untouched.
    expect(JSON.stringify(scrubEvent(event({ query_string: [['k', 'SECRET'], ['src', 'qr']] })))).not.toContain('SECRET')
    expect(JSON.stringify(scrubEvent(event({ query_string: { t: 'SECRET' } })))).not.toContain('SECRET')
  })

  it('leaves everything else as it is', () => {
    const url = 'https://n8builds.dev/blog?tag=k&utm_source=t&task=1&link=2'
    expect(withoutCodes(url)).toBe(url)
    expect(hasPrivateCode(url)).toBe(false)
    expect(hasPrivateCode('https://n8builds.dev/card?k=abc')).toBe(true)
    const when = new Date()
    const loop: Record<string, unknown> = { when, list: [1, null, undefined, true] }
    loop.self = loop
    const copy = stripCodes(loop)
    expect(copy.when).toBe(when)
    expect(copy.list).toEqual([1, null, undefined, true])
    expect(copy.self).toBe(copy)
  })
})

describe('scrubSpan', () => {
  it('drops bodies, cookies, credentials and private codes from a trace', () => {
    const span = {
      name: 'GET /card?k=SECRET',
      attributes: {
        'url.full': { type: 'string', value: 'https://n8builds.dev/card?k=SECRET' },
        'url.query': '?t=SECRET',
        'http.request.body.data': '{"email":"SECRET"}',
        'http.request.body.size': 120,
        'http.request.header.cookie': 'SECRET',
        'http.request.header.cookie.n8_card': 'SECRET',
        'http.request.header.authorization': 'SECRET',
        'http.request.header.user_agent': 'Firefox',
        'http.response.status_code': 200,
      },
    } as unknown as Parameters<typeof scrubSpan>[0]
    const scrubbed = scrubSpan(span)
    expect(JSON.stringify(scrubbed)).not.toContain('SECRET')
    expect(scrubbed.attributes).toMatchObject({ 'http.request.body.size': 120, 'http.request.header.user_agent': 'Firefox', 'http.response.status_code': 200 })
  })
})

describe('through a real Sentry client', () => {
  let sent: string[]
  beforeEach(() => {
    sent = []
    Sentry.init({
      dsn: 'https://key@o1.ingest.sentry.io/1',
      transport: () => ({
        send: async (envelope) => {
          sent.push(JSON.stringify(envelope))
          return {}
        },
        flush: async () => true,
      }),
      defaultIntegrations: false,
      dataCollection: dataCollection(),
      tracesSampleRate: 1,
      beforeSend: scrubEvent as never,
      beforeSendSpan: scrubSpan as never,
    })
  })
  afterEach(() => Sentry.close())

  /** A fresh lib/sentry/alert.ts (its repeat window starts empty) that uses this client. */
  async function alerts() {
    vi.resetModules()
    vi.doMock('@sentry/nextjs', () => ({ captureMessage: Sentry.captureMessage }))
    return import('@/lib/sentry/alert')
  }

  it('an alert names the problem and its code, and nothing about the visitor', async () => {
    const { alertOwner } = await alerts()
    Sentry.withIsolationScope((scope) => {
      scope.setUser({ ip_address: '203.0.113.7', email: 'ottoline@example.com' })
      scope.addBreadcrumb({ message: 'ottoline@example.com' })
      scope.setExtra('form', { name: 'Ottoline' })
      scope.addEventProcessor((e) => ({ ...e, request: { url: 'https://n8builds.dev/api/contact', data: 'Ottoline', headers: { 'x-forwarded-for': '203.0.113.7' } } }))
      alertOwner('A contact form message did not reach you', { cause: 'suppressed' })
    })
    await Sentry.flush()
    expect(sent).toHaveLength(1)
    expect(sent[0]).toContain('A contact form message did not reach you (suppressed)')
    expect(sent[0]).toContain('"infer_ip":"never"')
    expect(sent[0]).not.toMatch(/ottoline|203\.0\.113\.7/i)
  })

  it('the same alert goes once in ten minutes, a different one at once', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    try {
      const { alertOwner } = await alerts()
      alertOwner('Newsletter sign-ups are failing', { cause: 'Kit 503' })
      alertOwner('Newsletter sign-ups are failing', { cause: 'Kit 503' })
      alertOwner('Waitlist sign-ups are failing', { cause: 'Kit 503' })
      vi.setSystemTime(Date.now() + 10 * 60 * 1000)
      alertOwner('Newsletter sign-ups are failing', { cause: 'Kit 503' })
    } finally {
      vi.useRealTimers()
    }
    await Sentry.flush()
    expect(sent).toHaveLength(3)
  })

  it('an error keeps its stack and loses the private code in its message', async () => {
    Sentry.captureException(new Error('could not load /card?k=SECRET'))
    await Sentry.flush()
    expect(sent[0]).toContain('could not load /card?k=[removed]')
    expect(sent[0]).toContain('stacktrace')
  })

  it('a trace goes without the private code', async () => {
    // Named as the SDK names a request: by its path, without the query (the name also goes in the envelope's header, which no hook sees).
    Sentry.startSpan({ name: 'GET /card', attributes: { 'url.full': 'https://n8builds.dev/card?k=SECRET' } }, () => {
      Sentry.startSpan({ name: 'GET /api/x?t=SECRET' }, () => {})
    })
    await Sentry.flush()
    expect(sent.join()).toContain('/card?k=[removed]')
    expect(sent.join()).toContain('/api/x?t=[removed]')
    expect(sent.join()).not.toContain('SECRET')
  })

  it('a cause is a code, never an error message', async () => {
    const { alertCause } = await alerts()
    const { KitError: Kit } = await import('@/lib/newsletter/kit')
    const { EmailRefusedError: Refused } = await import('@/lib/email/refused')
    expect(alertCause(new Refused('cap_app_day'))).toBe('cap_app_day')
    expect(alertCause(new Kit('kit POST /subscribers 503', 503))).toBe('Kit 503')
    expect(alertCause(new Kit('unreachable', 0))).toBe('Kit unreachable')
    expect(alertCause(new TypeError('cannot email ada@example.com'))).toBe('TypeError')
    expect(alertCause('ada@example.com')).toBe('error')
    expect([KitError.name, EmailRefusedError.name]).toEqual(['KitError', 'EmailRefusedError'])
  })
})

describe('what every runtime collects', () => {
  it('has no bodies and no cookies', () => {
    expect(dataCollection()).toMatchObject({ httpBodies: [], cookies: false, stackFrameVariables: false })
  })
})
