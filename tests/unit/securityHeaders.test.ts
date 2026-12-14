import { describe, expect, it } from 'vitest'
import { buildContentSecurityPolicy, securityHeaders, sentryCspReportUri } from '@/lib/security/headers.mjs'

function directive(csp: string, name: string): string | undefined {
  return csp.split(';').map((d) => d.trim()).find((d) => d === name || d.startsWith(`${name} `))
}

describe('sentryCspReportUri', () => {
  it('derives the security endpoint from a DSN', () => {
    expect(sentryCspReportUri('https://abc123@o4507.ingest.us.sentry.io/4508')).toBe(
      'https://o4507.ingest.us.sentry.io/api/4508/security/?sentry_key=abc123'
    )
  })

  it('returns null for a missing or malformed DSN', () => {
    expect(sentryCspReportUri(undefined)).toBeNull()
    expect(sentryCspReportUri('')).toBeNull()
    expect(sentryCspReportUri('not a url')).toBeNull()
    expect(sentryCspReportUri('https://o1.ingest.sentry.io/4508')).toBeNull()
  })
})

describe('buildContentSecurityPolicy', () => {
  it('never allows eval or websockets in production', () => {
    const csp = buildContentSecurityPolicy()
    expect(directive(csp, 'script-src')).not.toContain("'unsafe-eval'")
    expect(directive(csp, 'connect-src')).not.toContain('ws:')
  })

  it('allows eval and the HMR websocket under next dev', () => {
    const csp = buildContentSecurityPolicy({ dev: true })
    expect(directive(csp, 'script-src')).toContain("'unsafe-eval'")
    expect(directive(csp, 'connect-src')).toContain('ws:')
  })

  it('allows the Cloudflare Web Analytics beacon and its endpoint', () => {
    const csp = buildContentSecurityPolicy()
    expect(directive(csp, 'script-src')).toContain('https://static.cloudflareinsights.com')
    expect(directive(csp, 'connect-src')).toContain('https://cloudflareinsights.com')
  })

  it('allows Turnstile, GA and the image hosts', () => {
    const csp = buildContentSecurityPolicy()
    expect(directive(csp, 'script-src')).toContain('https://challenges.cloudflare.com')
    expect(directive(csp, 'frame-src')).toContain('https://challenges.cloudflare.com')
    expect(directive(csp, 'script-src')).toContain('https://www.googletagmanager.com')
    expect(directive(csp, 'connect-src')).toContain('https://*.google-analytics.com')
    // GA4's /g/collect hits on www.google.com (Sentry N8BUILDS-3, 2026-10-28).
    expect(directive(csp, 'connect-src')).toContain('https://www.google.com')
    expect(directive(csp, 'img-src')).toContain('https://cdn.sanity.io')
  })

  it('allows X post images (avatars, photos, posters) and nothing else from X', () => {
    const csp = buildContentSecurityPolicy()
    expect(directive(csp, 'img-src')).toContain('https://pbs.twimg.com')
    for (const name of ['script-src', 'frame-src', 'style-src']) {
      expect(directive(csp, name)).not.toMatch(/twimg\.com|twitter\.com|x\.com/)
    }
    // connect-src has video.twimg.com only (the card fetches its video file without a Referer).
    expect(directive(csp, 'connect-src')).not.toMatch(/pbs\.twimg\.com|twitter\.com|x\.com/)
  })

  it('allows X post video from video.twimg.com in media-src and connect-src only', () => {
    const csp = buildContentSecurityPolicy()
    expect(directive(csp, 'media-src')).toContain('https://video.twimg.com')
    expect(directive(csp, 'connect-src')).toContain('https://video.twimg.com')
    expect(directive(csp, 'media-src')).not.toMatch(/pbs\.twimg\.com|\*/)
    expect(directive(csp, 'img-src')).not.toContain('video.twimg.com')
  })

  it('allows the live players as frames, and nothing else from Twitch or YouTube', () => {
    const frames = directive(buildContentSecurityPolicy(), 'frame-src')
    expect(frames).toContain('https://player.twitch.tv')
    expect(frames).toContain('https://www.youtube-nocookie.com')
    expect(frames).not.toContain('https://www.youtube.com')
    expect(directive(buildContentSecurityPolicy(), 'script-src')).not.toMatch(/twitch|youtube/)
  })

  it('allows giscus as a script, a frame and a stylesheet, and nothing else from it', () => {
    const csp = buildContentSecurityPolicy()
    expect(directive(csp, 'script-src')).toContain('https://giscus.app')
    expect(directive(csp, 'frame-src')).toContain('https://giscus.app')
    expect(directive(csp, 'style-src')).toContain('https://giscus.app')
    for (const name of ['connect-src', 'img-src', 'default-src']) {
      expect(directive(csp, name)).not.toContain('giscus')
    }
  })

  it("allows the desktop apps' demo packs: their module, manifest, WebAssembly and poster", () => {
    const csp = buildContentSecurityPolicy()
    const packs = 'https://demos.n8builds.dev'
    expect(directive(csp, 'script-src')).toContain(packs)
    expect(directive(csp, 'connect-src')).toContain(packs)
    expect(directive(csp, 'img-src')).toContain(packs)
    // Compiling WebAssembly, and nothing more: JavaScript eval stays off in production.
    expect(directive(csp, 'script-src')).toContain("'wasm-unsafe-eval'")
    expect(directive(csp, 'script-src')).not.toContain("'unsafe-eval'")
    for (const name of ['frame-src', 'style-src', 'default-src']) {
      expect(directive(csp, name)).not.toContain('demos.n8builds.dev')
    }
  })

  it('adds reporting only when given an endpoint', () => {
    expect(directive(buildContentSecurityPolicy(), 'report-uri')).toBeUndefined()
    const csp = buildContentSecurityPolicy({ reportUri: 'https://example.com/report' })
    expect(directive(csp, 'report-uri')).toBe('report-uri https://example.com/report')
    expect(directive(csp, 'report-to')).toBe('report-to csp')
  })
})

describe('securityHeaders', () => {
  const byKey = (headers: { key: string; value: string }[]) => Object.fromEntries(headers.map((h) => [h.key, h.value]))

  it('sets the expected headers and drops X-XSS-Protection', () => {
    const headers = byKey(securityHeaders())
    expect(headers['Content-Security-Policy']).toBeTruthy()
    expect(headers['Cross-Origin-Opener-Policy']).toBe('same-origin')
    expect(headers['X-Frame-Options']).toBe('DENY')
    expect(headers['Permissions-Policy']).toContain('camera=()')
    expect(headers['X-XSS-Protection']).toBeUndefined()
    expect(headers['Reporting-Endpoints']).toBeUndefined()
  })

  it('wires CSP reports to Sentry when a DSN is set', () => {
    const headers = byKey(securityHeaders({ sentryDsn: 'https://key@o1.ingest.sentry.io/42' }))
    const endpoint = 'https://o1.ingest.sentry.io/api/42/security/?sentry_key=key'
    expect(headers['Reporting-Endpoints']).toBe(`csp="${endpoint}"`)
    expect(headers['Content-Security-Policy']).toContain(`report-uri ${endpoint}`)
  })
})
