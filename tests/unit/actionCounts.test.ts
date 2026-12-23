import { NextRequest } from 'next/server'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { outTarget, pageArea, signupPage } from '@/lib/actionCounts'
import { testDatabases, type TestDatabases } from './d1'

vi.mock('server-only', () => ({}))
const afterCallbacks: (() => unknown)[] = []
let afterThrows = false
vi.mock('next/server', async (importOriginal) => ({
  ...(await importOriginal<typeof import('next/server')>()),
  after: (fn: () => unknown) => {
    if (afterThrows) throw new Error('no request')
    afterCallbacks.push(fn)
  },
}))
vi.mock('@/lib/logger', () => ({ logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() } }))
let db: TestDatabases['analytics'] | null = null
let dbFails = false
vi.mock('@/lib/db', () => ({
  analyticsDb: async () => {
    if (dbFails) throw new Error('down')
    return db
  },
}))
const limit = vi.fn()
vi.mock('@/lib/security/rateLimiter', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/security/rateLimiter')>()),
  checkRateLimit: (...args: unknown[]) => limit(...args),
}))
vi.mock('@/lib/security/turnstile', () => ({ verifyTurnstile: async () => true }))
vi.mock('@/lib/newsletter/server', () => ({ newsletterOn: async () => true, kit: () => null, kitFormId: async () => null }))
const kitTakes = vi.fn()
vi.mock('@/lib/newsletter/http', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/newsletter/http')>()),
  signUpWithKit: () => kitTakes(),
}))
vi.mock('@/lib/downloads', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/downloads')>()),
  latestAsset: async () => ({ url: 'https://github.com/n8watkins/pulse/file.exe', version: 'v1', size: 1 }),
}))

const { GET: download } = await import('@/app/download/[app]/route')
const { POST: count } = await import('@/app/api/count/route')
const { POST: signUp } = await import('@/app/api/newsletter/route')

let dbs: TestDatabases
beforeAll(async () => {
  dbs = await testDatabases()
})
afterAll(() => dbs.dispose())
beforeEach(async () => {
  afterCallbacks.length = 0
  afterThrows = false
  dbFails = false
  await dbs.reset()
  db = dbs.analytics
  limit.mockReset().mockResolvedValue({ allowed: true })
  kitTakes.mockReset().mockResolvedValue(true)
})

/** What was counted once the answers had gone out, as "metric field count". */
async function counted(): Promise<string[]> {
  await Promise.all(afterCallbacks.map((fn) => fn()))
  const { results } = await dbs.analytics.prepare('SELECT metric, field, count FROM analytics_daily ORDER BY metric, field').all()
  return results.map((r) => Object.values(r).join(' '))
}

describe('the names counts are kept under', () => {
  it('puts a path in its part of the site', () => {
    expect(pageArea('/')).toBe('home')
    expect(pageArea('/blog/beyond-prompting')).toBe('blog')
    expect(pageArea('/builds')).toBe('builds')
    for (const path of ['', '/nope', '/constructor', 'blog', '//evil', '/blogs']) expect(pageArea(path), path).toBe('other')
  })

  it('names the post or build a sign-up came from, within the column', () => {
    expect(signupPage('/blog/beyond-prompting')).toBe('blog/beyond-prompting')
    expect(signupPage('/blog/')).toBe('blog')
    expect(signupPage('/')).toBe('home')
    expect(signupPage(undefined)).toBe('other')
    expect(signupPage(`/blog/${'a'.repeat(90)}`)).toHaveLength(40)
    expect(signupPage('/blog/<b>')).toBe('blog')
  })

  it('counts GitHub and LinkedIn only', () => {
    expect(outTarget('github.com')).toBe('github')
    expect(outTarget('www.linkedin.com')).toBe('linkedin')
    for (const host of ['gist.github.com', 'github.com.evil.example', 'x.com', '']) expect(outTarget(host), host).toBeNull()
  })
})

describe('downloads', () => {
  const get = (app: string, init: { headers?: Record<string, string>; method?: string } = {}) =>
    download(new NextRequest(`https://n8builds.dev/download/${app}`, { ...init, headers: { 'user-agent': 'Mozilla/5.0', ...init.headers } }), {
      params: Promise.resolve({ app }),
    })

  it('counts each one by app, uncached, after sending the visitor on', async () => {
    const response = await get('pulse')
    expect(response.status).toBe(307)
    expect(response.headers.get('location')).toBe('https://github.com/n8watkins/pulse/file.exe')
    expect(response.headers.get('cache-control')).toBe('no-store')
    await get('pulse')
    expect(await counted()).toEqual(['download pulse 2'])
  })

  it('does not count a crawler, a prefetch, a HEAD check or an unknown app', async () => {
    await get('pulse', { headers: { 'user-agent': 'Googlebot/2.1' } })
    await get('pulse', { headers: { 'sec-purpose': 'prefetch;prerender' } })
    await get('pulse', { method: 'HEAD' })
    expect((await get('nope')).status).toBe(404)
    expect((await get('constructor')).status).toBe(404)
    expect(await counted()).toEqual([])
  })

  it('still downloads when counting is limited, the database is down, or nothing can be scheduled', async () => {
    limit.mockResolvedValue({ allowed: false, reason: 'limited' })
    expect((await get('pulse')).status).toBe(307)
    expect(await counted()).toEqual([])
    dbFails = true
    expect((await get('pulse')).status).toBe(307)
    await expect(Promise.all(afterCallbacks.map((fn) => fn()))).resolves.toBeDefined()
    afterThrows = true
    expect((await get('pulse')).status).toBe(307)
  })

  it('never hands the limiter an address', async () => {
    await get('pulse', { headers: { 'x-real-ip': '203.0.113.7' } })
    await counted()
    expect(limit).toHaveBeenCalledWith('ref-ip', expect.stringMatching(/^[0-9a-f]{24}$/))
  })
})

describe('clicks out', () => {
  const post = (body: string, headers: Record<string, string> = {}) =>
    count(
      new NextRequest('https://n8builds.dev/api/count', {
        method: 'POST',
        body,
        headers: { 'user-agent': 'Mozilla/5.0', origin: 'https://n8builds.dev', ...headers },
      })
    )

  it('counts one by site and part of the page address', async () => {
    expect((await post(JSON.stringify({ to: 'github', page: '/builds/pulse' }))).status).toBe(204)
    expect((await post(JSON.stringify({ to: 'linkedin', page: '/' }))).status).toBe(204)
    expect(await counted()).toEqual(['out:github builds 1', 'out:linkedin home 1'])
  })

  it('refuses other sites, other targets, junk and long bodies', async () => {
    expect((await post(JSON.stringify({ to: 'github', page: '/' }), { origin: 'https://evil.example' })).status).toBe(403)
    expect((await post(JSON.stringify({ to: 'x', page: '/' }))).status).toBe(400)
    expect((await post('{')).status).toBe(400)
    expect((await post('x'.repeat(600))).status).toBe(413)
    expect(await counted()).toEqual([])
  })
})

describe('newsletter sign-ups', () => {
  const post = (extra: Record<string, unknown> = {}) =>
    signUp(
      new NextRequest('https://n8builds.dev/api/newsletter', {
        method: 'POST',
        body: JSON.stringify({ email: 'reader@example.com', topics: ['everything'], turnstile: 't', honeypot: '', ...extra }),
        headers: { 'content-type': 'application/json' },
      })
    )

  it('counts one Kit accepted, by its page', async () => {
    expect((await post({ page: '/blog/beyond-prompting' })).status).toBe(200)
    expect(await counted()).toEqual(['signup:newsletter blog/beyond-prompting 1'])
  })

  it('takes a sign-up without a page, or with a bad one', async () => {
    expect((await post()).status).toBe(200)
    expect((await post({ page: 42 })).status).toBe(200)
    expect(await counted()).toEqual(['signup:newsletter other 2'])
  })

  it('counts nothing when Kit refuses, and signs up when counting cannot run', async () => {
    kitTakes.mockResolvedValue(false)
    expect((await post({ page: '/' })).status).toBe(503)
    expect(await counted()).toEqual([])
    kitTakes.mockResolvedValue(true)
    afterThrows = true
    expect((await post({ page: '/' })).status).toBe(200)
  })
})
