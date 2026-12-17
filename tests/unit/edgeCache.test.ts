import { readFileSync, readdirSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  COOKIE_PAGES,
  EDGE_STALE_SECONDS,
  IMAGE_CACHE_CONTROL,
  IMAGE_TTL_SECONDS,
  MAX_EDGE_TTL_SECONDS,
  edgeTtl,
  forCache,
  forEdge,
  mayUseEdgeCache,
  withImageCacheControl,
} from '@/worker/edge-cache.js'
import { MEDIA } from '@/worker/range.js'

const site = { host: 'n8builds.dev', uncachedPaths: MEDIA, cookiePages: COOKIE_PAGES }

/** Every page under app/ (not app/api) whose source calls cookies(), as its URL path. */
function pagesReadingCookies(dir = join(process.cwd(), 'app')): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) return entry.name === 'api' ? [] : pagesReadingCookies(path)
    if (!/^page\.tsx?$/.test(entry.name) || !/\bcookies\(\)/.test(readFileSync(path, 'utf8'))) return []
    const route = relative(join(process.cwd(), 'app'), dir).split(sep).filter((part) => !part.startsWith('('))
    return [`/${route.join('/')}`]
  })
}

describe('pages that read cookies', () => {
  // The cache drops the Cookie header on its way to the cached entrypoint, so a
  // page that reads cookies there never sees them (the card app stayed locked).
  it('never use the edge cache, signed in or not', () => {
    for (const cookie of [undefined, 'n8_card_session=x']) {
      const headers = cookie ? { cookie } : undefined
      expect(mayUseEdgeCache(request('/card/show', { headers }), site)).toBe(false)
      expect(mayUseEdgeCache(request('/card/show/manifest.webmanifest', { headers }), site)).toBe(false)
    }
    expect(mayUseEdgeCache(request('/card'), site)).toBe(true)
    expect(mayUseEdgeCache(request('/card/showcase'), site)).toBe(true)
  })

  it('are all listed (app/live reads one only in its test mode, never on the Worker)', () => {
    for (const page of pagesReadingCookies()) {
      if (page === '/live') continue
      expect(COOKIE_PAGES.test(page), `${page} calls cookies() but may use the edge cache`).toBe(true)
    }
  })
})

function request(path: string, init: RequestInit & { host?: string } = {}) {
  return new Request(`https://${init.host ?? 'n8builds.dev'}${path}`, init)
}

function response(cacheControl: string | null, init: ResponseInit = {}) {
  const headers = new Headers(init.headers)
  if (cacheControl) headers.set('Cache-Control', cacheControl)
  return new Response('<html></html>', { ...init, headers })
}

describe('mayUseEdgeCache', () => {
  it('lets a visitor’s page view and the uptime check use the cache', () => {
    expect(mayUseEdgeCache(request('/'), site)).toBe(true)
    expect(mayUseEdgeCache(request('/builds', { method: 'HEAD' }), site)).toBe(true)
    expect(mayUseEdgeCache(request('/_next/image?url=%2Fa.png&w=640&q=75'), site)).toBe(true)
  })

  it('keeps form posts, other hosts, videos, drafts and revalidations away from it', () => {
    expect(mayUseEdgeCache(request('/api/contact', { method: 'POST' }), site)).toBe(false)
    expect(mayUseEdgeCache(request('/', { host: 'www.n8builds.dev' }), site)).toBe(false)
    expect(mayUseEdgeCache(request('/', { host: 'n8builds-web.example.workers.dev' }), site)).toBe(false)
    expect(mayUseEdgeCache(request('/videos/clip.mp4'), site)).toBe(false)
    expect(mayUseEdgeCache(request('/blog', { headers: { cookie: 'a=1; __prerender_bypass=x' } }), site)).toBe(false)
    expect(mayUseEdgeCache(request('/', { headers: { 'x-prerender-revalidate': 'id' } }), site)).toBe(false)
    expect(mayUseEdgeCache(request('/', { headers: { authorization: 'Bearer x' } }), site)).toBe(false)
  })

  it('ignores cookies that change nothing on the page', () => {
    expect(mayUseEdgeCache(request('/', { headers: { cookie: 'consent=yes' } }), site)).toBe(true)
  })
})

describe('edgeTtl', () => {
  it('keeps ISR and static pages for their revalidate time, capped at a day', () => {
    expect(edgeTtl(response('s-maxage=3600, stale-while-revalidate=31535400'))).toBe(3600)
    expect(edgeTtl(response('s-maxage=31536000'))).toBe(MAX_EDGE_TTL_SECONDS)
  })

  it('keeps public answers with a max-age, like the image optimizer’s', () => {
    expect(edgeTtl(response('public, max-age=14400, must-revalidate'))).toBe(14400)
  })

  it('never keeps private, dynamic, unmarked, cookie-setting, stale or failed answers', () => {
    expect(edgeTtl(response('private, no-cache, no-store, max-age=0, must-revalidate'))).toBe(0)
    expect(edgeTtl(response(null))).toBe(0)
    expect(edgeTtl(response('public, max-age=0'))).toBe(0)
    expect(edgeTtl(response('s-maxage=3600', { headers: { 'Set-Cookie': 'a=1' } }))).toBe(0)
    expect(edgeTtl(response('s-maxage=3600', { headers: { 'x-nextjs-cache': 'STALE' } }))).toBe(0)
    expect(edgeTtl(response('s-maxage=3600', { status: 404 }))).toBe(0)
  })
})

describe('forEdge', () => {
  it('tells only the edge how long to keep a page, and keeps the browser’s header', () => {
    const marked = forEdge(response('s-maxage=3600'))
    expect(marked.headers.get('Cloudflare-CDN-Cache-Control')).toBe(
      `public, max-age=3600, stale-while-revalidate=${EDGE_STALE_SECONDS}`
    )
    expect(marked.headers.get('Cache-Control')).toBe('s-maxage=3600')
  })

  it('marks everything else no-store, so the cache’s default rules never keep it', () => {
    expect(forEdge(response(null)).headers.get('Cloudflare-CDN-Cache-Control')).toBe('no-store')
  })

  it('keeps a picture made from a content-hashed source (OpenNext marks it immutable)', () => {
    // node_modules/@opennextjs/cloudflare/dist/cli/templates/images.js: createImageResponse()
    // for a /_next/static/media/ source; a public/ source gets no Cache-Control at all.
    const picture = forEdge(response('public, max-age=315360000, immutable', { headers: { Vary: 'Accept' } }))
    expect(picture.headers.get('Cloudflare-CDN-Cache-Control')).toBe(`public, max-age=${MAX_EDGE_TTL_SECONDS}, stale-while-revalidate=${EDGE_STALE_SECONDS}`)
    expect(picture.headers.get('Cache-Control')).toBe('public, max-age=315360000, immutable')
  })
})

describe('withImageCacheControl', () => {
  const imageRequest = (source: string) => request(`/_next/image?url=${encodeURIComponent(source)}&w=1080&q=75`)
  const picture = (cacheControl: string | null = null, init: ResponseInit = {}) =>
    response(cacheControl, { ...init, headers: { 'Content-Type': 'image/avif', Vary: 'Accept', ...init.headers } })

  it('gives a picture made from a public/ file or a Sanity URL a day, for browsers and the edge', () => {
    // OpenNext marks only content-hashed sources; these come back with no Cache-Control at all.
    for (const source of ['/n8games/hero.webp', 'https://cdn.sanity.io/images/abgyc32w/production/abc-1200x630.png']) {
      const marked = forEdge(withImageCacheControl(imageRequest(source), picture()))
      expect(marked.headers.get('Cache-Control')).toBe(IMAGE_CACHE_CONTROL)
      expect(marked.headers.get('Cloudflare-CDN-Cache-Control')).toBe(
        `public, max-age=${IMAGE_TTL_SECONDS}, stale-while-revalidate=${EDGE_STALE_SECONDS}`
      )
      expect(marked.headers.get('Vary')).toBe('Accept')
    }
  })

  it('leaves a picture that already says how long to keep it as it is', () => {
    const immutable = picture('public, max-age=315360000, immutable')
    expect(withImageCacheControl(imageRequest('/_next/static/media/lap.0a1b2c3d.webp'), immutable)).toBe(immutable)
  })

  it('never marks a refusal, an upstream failure or a non-image as cacheable', () => {
    const source = imageRequest('/missing.png')
    for (const failed of [
      new Response('"url" parameter is required', { status: 400 }),
      new Response('"url" parameter is valid but upstream response is invalid', { status: 404 }),
      new Response('"url" parameter is valid but upstream response timed out', { status: 504 }),
      response(null, { headers: { 'Content-Type': 'text/plain' } }),
    ]) {
      const marked = withImageCacheControl(source, failed)
      expect(marked).toBe(failed)
      expect(forEdge(marked).headers.get('Cloudflare-CDN-Cache-Control')).toBe('no-store')
    }
  })

  it('leaves every other path alone', () => {
    const page = response(null, { headers: { 'Content-Type': 'image/png' } })
    expect(withImageCacheControl(request('/icon.png'), page)).toBe(page)
  })
})

describe('forCache', () => {
  const image = (accept?: string) =>
    forCache(request('/_next/image?url=%2F_next%2Fstatic%2Fmedia%2Flap.0a1b2c3d.webp&w=2048&q=75', accept === undefined ? {} : { headers: { accept } }))

  it('keys a picture on the format it will be made in, not on how the browser words Accept', () => {
    expect(image('image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8').headers.get('accept')).toBe('image/avif')
    expect(image('image/avif,image/webp,*/*').headers.get('accept')).toBe('image/avif')
    expect(image('image/webp,*/*').headers.get('accept')).toBe('image/webp')
    expect(image('image/png,image/svg+xml,image/*;q=0.8,*/*;q=0.5').headers.get('accept')).toBe('*/*')
    expect(image().headers.get('accept')).toBe('*/*')
  })

  it('leaves every other request as it came', () => {
    const page = request('/games', { headers: { accept: 'text/html,*/*' } })
    const keyed = forCache(page)
    expect(keyed.url).toBe(page.url)
    expect([...keyed.headers]).toEqual([...page.headers])
  })

  // Sentry's wrapper round ctx.exports keeps the browser's headers only for a
  // request that is `instanceof Request`; OpenNext replaces the global Request
  // with a subclass on an isolate's first request, after the Worker was handed
  // its own (2026-12-17: every client navigation got the HTML page).
  it('hands on a request of the current global Request, with every header, after OpenNext swaps it', () => {
    const native = globalThis.Request
    const incoming = request('/blog/a-post?_rsc=abc', {
      headers: { rsc: '1', 'next-router-segment-prefetch': '/_tree', cookie: 'a=1', accept: '*/*' },
    })
    globalThis.Request = class extends native {}
    try {
      expect(incoming instanceof globalThis.Request).toBe(false)
      const keyed = forCache(incoming)
      expect(keyed instanceof globalThis.Request).toBe(true)
      expect(Object.fromEntries(keyed.headers)).toEqual(Object.fromEntries(incoming.headers))
      expect(keyed.url).toBe(incoming.url)
    } finally {
      globalThis.Request = native
    }
  })
})
