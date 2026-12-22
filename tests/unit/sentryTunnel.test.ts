import { beforeEach, describe, expect, it, vi } from 'vitest'
import { MAX_ENVELOPE_BYTES, forwardEnvelope } from '@/lib/sentry/tunnel'

const DSN = 'https://publickey@o111.ingest.us.sentry.io/222'

async function loadRoute(dsn: string | undefined) {
  vi.resetModules()
  vi.stubEnv('NEXT_PUBLIC_SENTRY_DSN', dsn ?? '')
  return import('@/app/monitoring/route')
}

function envelope(dsn: string, item = '{"type":"event"}\n{}') {
  return new Request('http://localhost/monitoring', {
    method: 'POST',
    body: `${JSON.stringify({ dsn, sent_at: '2026-10-22T00:00:00Z' })}\n${item}`,
  })
}

const upstream = vi.fn(async (_url: string, _init?: RequestInit) => new Response(null, { status: 200 }))

beforeEach(() => {
  upstream.mockClear()
  vi.stubGlobal('fetch', upstream)
})

describe('the size limit', () => {
  it('refuses an envelope over it by its Content-Length, unread', async () => {
    const request = new Request('https://n8builds.dev/monitoring', { method: 'POST', body: 'x', headers: { 'content-length': String(MAX_ENVELOPE_BYTES + 1) } })
    expect((await forwardEnvelope(request, DSN)).status).toBe(413)
    expect(upstream).not.toHaveBeenCalled()
  })

  it('stops reading one that never said how large it is', async () => {
    const chunk = new Uint8Array(1024 * 1024)
    let sent = 0
    const body = new ReadableStream({
      pull(controller) {
        sent++
        controller.enqueue(chunk)
      },
    })
    const request = new Request('https://n8builds.dev/monitoring', { method: 'POST', body, duplex: 'half' } as RequestInit)
    expect((await forwardEnvelope(request, DSN)).status).toBe(413)
    expect(sent).toBeLessThan(25)
    expect(upstream).not.toHaveBeenCalled()
  })
})

describe('/monitoring Sentry tunnel', () => {
  it("forwards envelopes for the site's own project", async () => {
    const { POST } = await loadRoute(DSN)
    const response = await POST(envelope(DSN))

    expect(response.status).toBe(200)
    expect(upstream).toHaveBeenCalledOnce()
    expect(upstream.mock.calls[0][0]).toBe('https://o111.ingest.us.sentry.io/api/222/envelope/')
  })

  it('refuses other projects and other orgs (no open relay)', async () => {
    const { POST } = await loadRoute(DSN)

    expect((await POST(envelope('https://k@o111.ingest.us.sentry.io/999'))).status).toBe(400)
    expect((await POST(envelope('https://k@o999.ingest.de.sentry.io/222'))).status).toBe(400)
    expect((await POST(envelope('https://k@evil.example/222'))).status).toBe(400)
    expect(upstream).not.toHaveBeenCalled()
  })

  it('refuses malformed envelopes', async () => {
    const { POST } = await loadRoute(DSN)
    const response = await POST(new Request('http://localhost/monitoring', { method: 'POST', body: 'not json' }))

    expect(response.status).toBe(400)
    expect(upstream).not.toHaveBeenCalled()
  })

  it('is off without a DSN', async () => {
    const { POST } = await loadRoute(undefined)

    expect((await POST(envelope(DSN))).status).toBe(404)
    expect(upstream).not.toHaveBeenCalled()
  })
})

describe('forwardEnvelope (the Worker answers /monitoring before Next)', () => {
  it("forwards the site's own envelopes with the DSN the Worker passes, bytes unchanged", async () => {
    const binary = new Uint8Array([0x7b, 0x7d, 0x0a, 0x00, 0xff, 0x0a])
    const body = new Uint8Array([...new TextEncoder().encode(`${JSON.stringify({ dsn: DSN })}\n`), ...binary])
    const response = await forwardEnvelope(new Request('https://n8builds.dev/monitoring', { method: 'POST', body }), DSN)

    expect(response.status).toBe(200)
    expect(upstream).toHaveBeenCalledOnce()
    expect(upstream.mock.calls[0][0]).toBe('https://o111.ingest.us.sentry.io/api/222/envelope/')
    expect(upstream.mock.calls[0][1]?.body).toEqual(body)
  })

  it('passes on Sentry’s own status and refuses other projects', async () => {
    upstream.mockResolvedValueOnce(new Response(null, { status: 429 }))
    expect((await forwardEnvelope(envelope(DSN), DSN)).status).toBe(429)
    expect((await forwardEnvelope(envelope('https://k@o111.ingest.us.sentry.io/999'), DSN)).status).toBe(400)
    expect((await forwardEnvelope(envelope('{"dsn":null}'), DSN)).status).toBe(400)
    expect((await forwardEnvelope(envelope(DSN), undefined)).status).toBe(404)
    expect(upstream).toHaveBeenCalledOnce()
  })
})
