// The Worker's own edge cache (Workers Cache, https://developers.cloudflare.com/workers/cache/).
//
// The default entrypoint (worker/index.js) runs on every request and is cheap:
// it decides here whether a request may be answered from the cache, and if so
// passes it to the CachedPages entrypoint, which Cloudflare's cache sits in
// front of (wrangler.jsonc "cache" and "exports"). A cache hit returns the
// stored page without running Next, so it costs no CPU time; only a miss runs
// OpenNext, and its answer is kept for the next visitor.
//
// What may be cached is decided twice, on the request and on the response:
// - The request: a GET or HEAD for the site's own host, from a visitor with no
//   draft-mode cookie, that is not one of OpenNext's own revalidations or a
//   video (worker/range.js answers byte ranges itself), nor a page that reads
//   the visitor's cookies: Cloudflare's cache drops the Cookie header on its way
//   to the cached entrypoint, so such a page would only ever see a stranger
//   (the card app at /card/show stayed locked after a good passkey, 2026-12-16).
// - The response: only what Next itself marks as the same for everyone, an
//   ISR or static page (`s-maxage`) or a `public` answer with a max-age (the
//   image optimizer, given one by withImageCacheControl). Anything else is marked no-store for the edge, so a
//   response without Cache-Control is never kept by the cache's default rules.
//   A page OpenNext served stale (its revalidation is still running) is not
//   kept either, so the cache never holds an old copy after a publish.
//
// Sanity's publish webhook empties this cache (purgeEverything below, called by
// app/api/sanity/revalidate), and every deploy starts with an empty one (the
// Worker version is part of the cache key).

import { IMAGE_FORMATS } from '../lib/image-formats.mjs'

/** The longest an edge copy stays fresh before Cloudflare asks the Worker again. */
export const MAX_EDGE_TTL_SECONDS = 86_400

/** After that, the old copy is still served while one request refreshes it. */
export const EDGE_STALE_SECONDS = 86_400

const DRAFT_MODE_COOKIE = /(?:^|;\s*)__prerender_bypass=/

/**
 * The pages that read the visitor's cookies (cookies() in app/), which must
 * never go through the cache. tests/unit/edgeCache.test.ts fails when a page
 * outside app/api calls cookies() and is not listed here. (app/live reads a
 * cookie only in its test mode, which never runs on the Worker.)
 */
export const COOKIE_PAGES = /^\/card\/show(?:\/|$)/

/**
 * Whether this request may be answered from the edge cache.
 * @param {Request} request
 * @param {{ host: string, uncachedPaths: RegExp, cookiePages: RegExp }} site
 */
export function mayUseEdgeCache(request, site) {
  if (request.method !== 'GET' && request.method !== 'HEAD') return false
  const url = new URL(request.url)
  // The cache key has no host in it, so www (redirected by next.config.mjs)
  // and workers.dev never read or write it.
  if (url.hostname !== site.host) return false
  if (site.uncachedPaths.test(url.pathname)) return false
  if (site.cookiePages.test(url.pathname)) return false
  if (request.headers.has('authorization')) return false
  // OpenNext's background revalidation must reach Next, not the cached copy.
  if (request.headers.has('x-prerender-revalidate')) return false
  // A draft preview is for the one browser that asked.
  if (DRAFT_MODE_COOKIE.test(request.headers.get('cookie') ?? '')) return false
  return true
}

/**
 * The request as the cached entrypoint should see it.
 *
 * Always a new Request made with the global Request of the moment, never the
 * one the Worker was given. Sentry wraps `ctx.exports` (withSentry in
 * worker/index.js) and adds its trace headers to every `fetch` through it;
 * when the request is not `instanceof Request`, it sends the trace headers
 * alone and every header the browser sent is dropped. OpenNext swaps the
 * global Request for a subclass on the first request an isolate serves
 * (.open-next/cloudflare/init.js), so from the second request on the Worker's
 * own request failed that test: Next never saw RSC, Next-Router-*, Accept,
 * Accept-Encoding or Cookie, answered every client navigation and prefetch
 * with the full HTML page, and the browser fell back to loading each post as
 * a whole new page (owner, 2026-12-17: posts seemed slow to open).
 *
 * The image optimizer
 * (/_next/image) answers in the first of IMAGE_FORMATS the browser's Accept
 * lists, with `Vary: Accept`, and the edge cache keeps one copy per Accept
 * value, compared verbatim (https://developers.cloudflare.com/workers/cache/configuration/).
 * Every browser words Accept its own way, so an image request keeps only the
 * part that decides the format: at most three copies of each picture, shared
 * by every browser that gets the same one.
 * @param {Request} request
 */
export function forCache(request) {
  const keyed = new Request(request)
  if (new URL(request.url).pathname !== '/_next/image') return keyed
  const accept = request.headers.get('accept') ?? ''
  keyed.headers.set('accept', IMAGE_FORMATS.find((format) => accept.includes(format)) ?? '*/*')
  return keyed
}

/**
 * How long a picture the image optimizer made may be kept, by browsers and the
 * edge alike: next.config.mjs `images.minimumCacheTTL`, which OpenNext does not read.
 */
export const IMAGE_TTL_SECONDS = 86_400

/**
 * The browser's Cache-Control for such a picture, as `next start` sends it. No
 * stale-while-revalidate: Firefox applies it itself (see forBrowsers in
 * worker/index.js), so a file in public/ replaced under the same name would
 * show its old picture for longer than the day. The edge still gets
 * EDGE_STALE_SECONDS from forEdge(), since a deploy or a publish empties it.
 */
export const IMAGE_CACHE_CONTROL = `public, max-age=${IMAGE_TTL_SECONDS}, must-revalidate`

/**
 * The image optimizer's answer with the Cache-Control `next start` would give it.
 * OpenNext (dist/cli/templates/images.js in @opennextjs/cloudflare) marks only
 * a picture made from a content-hashed source (/_next/static/media/, immutable)
 * or from an upstream that says immutable; one made from a public/ file or a
 * Sanity URL comes back with no Cache-Control at all, so neither the edge
 * (edgeTtl reads it as no-store) nor the browser could keep it. Only a
 * picture gets one: a refusal or an upstream failure stays unmarked.
 * @param {Request} request
 * @param {Response} response
 */
export function withImageCacheControl(request, response) {
  if (new URL(request.url).pathname !== '/_next/image') return response
  if (response.status !== 200 || response.headers.has('cache-control')) return response
  if (!response.headers.get('content-type')?.startsWith('image/')) return response
  const marked = new Response(response.body, response)
  marked.headers.set('Cache-Control', IMAGE_CACHE_CONTROL)
  return marked
}

/**
 * Seconds of `name=<seconds>` in a Cache-Control value, or null.
 * @param {string} cacheControl
 * @param {string} name
 */
function directive(cacheControl, name) {
  const match = new RegExp(`(?:^|,)\\s*${name}=(\\d+)`, 'i').exec(cacheControl)
  return match ? Number(match[1]) : null
}

/**
 * How long the edge may keep this response: seconds, or 0 for not at all.
 * Reads the Cache-Control Next sent, before worker/index.js rewrites it for browsers.
 * @param {Response} response
 */
export function edgeTtl(response) {
  if (response.status !== 200) return 0
  if (response.headers.has('set-cookie')) return 0
  for (const name of ['x-nextjs-cache', 'x-opennext-cache']) {
    if (response.headers.get(name)?.toUpperCase() === 'STALE') return 0
  }
  const cacheControl = response.headers.get('cache-control') ?? ''
  if (/\b(private|no-store|no-cache)\b/i.test(cacheControl)) return 0
  const shared = directive(cacheControl, 's-maxage')
  if (shared !== null) return Math.min(shared, MAX_EDGE_TTL_SECONDS)
  if (/\bpublic\b/i.test(cacheControl)) return Math.min(directive(cacheControl, 'max-age') ?? 0, MAX_EDGE_TTL_SECONDS)
  return 0
}

/**
 * The response with the edge's own Cache-Control (Cloudflare reads it and
 * strips it, so browsers never see it).
 * @param {Response} response
 */
export function forEdge(response) {
  const ttl = edgeTtl(response)
  const marked = new Response(response.body, response)
  marked.headers.set(
    'Cloudflare-CDN-Cache-Control',
    ttl > 0 ? `public, max-age=${ttl}, stale-while-revalidate=${EDGE_STALE_SECONDS}` : 'no-store'
  )
  return marked
}
