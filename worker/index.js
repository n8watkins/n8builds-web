// The Worker's entry point (wrangler.jsonc "main"): the OpenNext build of the
// site (.open-next/worker.js, written by `opennextjs-cloudflare build`),
// wrapped by Sentry, plus byte-range answers for the videos. See DEPLOY.md.
import * as Sentry from '@sentry/nextjs/cloudflare'
import { WorkerEntrypoint } from 'cloudflare:workers'
import openNext from '../.open-next/worker.js'
import { dataCollection } from '../lib/sentry-data-collection'
import { scrubEvent, scrubSpan } from '../lib/sentry-scrub'
import { MEDIA, fetchWithRanges } from './range.js'
import { COOKIE_PAGES, forCache, forEdge, mayUseEdgeCache, withImageCacheControl } from './edge-cache.js'
import { refuseGameOrigin } from './game-gate.js'
import { announcementAlerts, postEmailAlerts } from './alerts.js'
import { releaseDuePosts } from '../lib/blog-release'
import { missingFileResponse } from './missing-file.js'
import { TUNNEL_PATH, forwardEnvelope } from '../lib/sentry/tunnel'
import { purgeExpired } from '../lib/retention'
import { WaitlistStore } from '../lib/waitlist/store'
import { kitClient } from '../lib/newsletter/kit'
import { readSwitch, setSwitch, switchLog } from '../lib/newsletter/switch'
import { PostEmails, SITE, sanityPosts } from '../lib/newsletter/posts'
import { sendDraftNotice } from '../lib/newsletter/draftNotice'
import { rateLimitIpKey } from '../lib/security/ipKey'
import { PORTFOLIO_ORIGIN, portfolioCorsHeaders } from '../lib/security/contactSite'
import { Announcements as AnnouncementService } from '../lib/announce/service'
import { EMAIL_CONFIG } from '../lib/email/config'

/**
 * wrangler.jsonc triggers: every 15 minutes, the next batch of an announcement
 * (lib/announce/service.ts) and the newsletter draft of a new blog post
 * (lib/newsletter/posts.ts), and a refresh of the pages for a scheduled post
 * whose date has come (lib/blog-release.ts).
 */
const ANNOUNCE_CRON = '*/15 * * * *'

// The Durable Objects (wrangler.jsonc durable_objects): the ISR revalidation
// queue, the tag cache (on-demand revalidation), and the rate-limit counters.
export { DOQueueHandler, DOShardedTagCache } from '../.open-next/worker.js'
export { RateLimitCounter } from './rate-limit-counter.js'

const DRAFT_MODE_COOKIE = /(?:^|;\s*)__prerender_bypass=/

/**
 * What may come from the edge cache (worker/edge-cache.js): the site's own
 * host only, never the videos, which worker/range.js answers in ranges, and
 * never a page that reads the visitor's cookies (the cache strips them): the
 * card app (COOKIE_PAGES in worker/edge-cache.js).
 */
const EDGE_CACHE_SITE = { host: 'n8builds.dev', uncachedPaths: MEDIA, cookiePages: COOKIE_PAGES }

/**
 * The uptime check's URL (OpenPing, Sentry): answered here, before Next, so a
 * check every minute costs next to no CPU. It proves the Worker is deployed
 * and starts; the pages themselves are checked by the E2E tests and the deploy.
 */
function health() {
  return new Response('ok', {
    headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' },
  })
}

/**
 * Next marks prerendered pages `s-maxage=<revalidate>, stale-while-revalidate`
 * for a CDN in front of it. There is none here (OpenNext's own cache in R2
 * plays that part), and Firefox applies stale-while-revalidate itself, so a
 * second visit would show the old page first. Browsers get what Vercel sent
 * them instead: revalidate every time.
 * @param {Request} request
 * @param {Response} response
 */
function forBrowsers(request, response) {
  // A draft preview (Next's draft-mode cookie, docs/SANITY.md) is for the one
  // browser that asked: never stored anywhere, never indexed.
  if (DRAFT_MODE_COOKIE.test(request.headers.get('Cookie') ?? '')) {
    const draft = new Response(response.body, response)
    draft.headers.set('Cache-Control', 'private, no-store')
    draft.headers.set('X-Robots-Tag', 'noindex, nofollow')
    return draft
  }
  if (!response.headers.get('Cache-Control')?.includes('s-maxage')) return response
  const fresh = new Response(response.body, response)
  fresh.headers.set('Cache-Control', 'public, max-age=0, must-revalidate')
  return fresh
}

/**
 * @typedef {{
 *   ASSETS: { fetch: (request: Request) => Promise<Response> },
 *   CONTACT_RATE_LIMITER: { limit: (options: { key: string }) => Promise<{ success: boolean }> },
 *   SENTRY_RELAY_RATE_LIMITER: { limit: (options: { key: string }) => Promise<{ success: boolean }> },
 *   WAITLIST_DB: import('../lib/db').D1Database,
 *   ANALYTICS_DB: import('../lib/db').D1Database,
 *   KIT_API_KEY?: string,
 *   KIT_FORM_ID?: string,
 *   MAILROOM?: import('../lib/announce/service').AnnounceMailroom,
 *   CONTACT_EMAIL_TO?: string,
 *   APP_ENV?: string,
 *   SENTRY_DSN?: string,
 *   SANITY_WEBHOOK_SECRET?: string,
 *   WORKER_SELF_REFERENCE?: { fetch: (url: string, init: RequestInit) => Promise<Response> },
 * }} Env
 */

/**
 * The one write n8builds-admin needs: deleting a waitlist address on request.
 * A named entrypoint, reachable only through the admin's service binding
 * (wrangler.jsonc there), never from the internet, so this Worker stays the
 * only writer of n8builds-waitlist (docs/DATABASE.md).
 * @extends {WorkerEntrypoint<Env>}
 */
export class WaitlistAdmin extends WorkerEntrypoint {
  /**
   * @param {string} id the entry's id (32 hex characters)
   * @returns {Promise<boolean>} whether there was an entry to delete
   */
  async deleteSubscriber(id) {
    if (typeof id !== 'string' || !/^[a-f0-9]{32}$/.test(id)) throw new Error('invalid waitlist id')
    return new WaitlistStore(this.env.WAITLIST_DB).remove(id)
  }
}

/** @param {Env} env */
const announcements = (env) =>
  new AnnouncementService({ db: env.WAITLIST_DB, mailroom: env.MAILROOM, ownerEmail: env.CONTACT_EMAIL_TO || EMAIL_CONFIG.to })

/**
 * Announcements to the waitlist (lib/announce/service.ts): the admin's
 * Announcements page binds this as ANNOUNCE (service n8builds-web,
 * entrypoint Announcements). Like WaitlistAdmin, it is reachable only through
 * a service binding, never from the internet, and every call comes from the
 * owner; the methods that change something take the owner's login (`actor`)
 * for the audit log. The cron below does the sending.
 * @extends {WorkerEntrypoint<Env>}
 */
export class Announcements extends WorkerEntrypoint {
  projects() {
    return announcements(this.env).projects()
  }

  templates() {
    return announcements(this.env).templates()
  }

  /** @param {import('../lib/announce/service').AnnounceRequest} request */
  preview(request) {
    return announcements(this.env).preview(request)
  }

  /**
   * @param {import('../lib/announce/service').AnnounceRequest} request
   * @param {string} actor
   */
  sendTest(request, actor) {
    return announcements(this.env).sendTest(request, actor)
  }

  /**
   * Starts sending at once, in the background; the cron carries on from there.
   * @param {import('../lib/announce/service').AnnounceRequest} request
   * @param {string} actor
   */
  async start(request, actor) {
    const result = await announcements(this.env).start(request, actor)
    if ('id' in result) this.ctx.waitUntil(runAnnouncements(this.env))
    return result
  }

  /** @param {string} id */
  status(id) {
    return announcements(this.env).status(id)
  }

  /** @param {{ limit?: number }} [options] */
  list(options) {
    return announcements(this.env).list(options)
  }

  /**
   * @param {string} id
   * @param {string} actor
   */
  cancel(id, actor) {
    return announcements(this.env).cancel(id, actor)
  }
}

/**
 * The newsletter's admin side (lib/newsletter/): the admin's Newsletter page
 * binds this as NEWSLETTER (service n8builds-web, entrypoint
 * NewsletterAdmin) for the owner's "Turn newsletter on/off". Like
 * Announcements, it is reachable only through a service binding, never from
 * the internet; setSwitch takes the owner's login (`actor`) for the log.
 * @extends {WorkerEntrypoint<Env>}
 */
export class NewsletterAdmin extends WorkerEntrypoint {
  /**
   * The switch, its latest changes, and Kit's side: whether the key is set,
   * the form in use and the confirmed count (or why Kit couldn't say).
   */
  async status() {
    const db = this.env.WAITLIST_DB
    const kit = kitClient({ apiKey: this.env.KIT_API_KEY })
    /** @type {{ configured: boolean, formId: string | null, confirmed: number | null, error: string | null }} */
    const kitStatus = { configured: Boolean(kit), formId: null, confirmed: null, error: null }
    if (kit) {
      try {
        kitStatus.formId = this.env.KIT_FORM_ID?.trim() || (await kit.onlyForm())
        kitStatus.confirmed = await kit.confirmedCount()
      } catch (error) {
        kitStatus.error = error instanceof Error ? error.message : 'error'
      }
    }
    const state = await readSwitch(db)
    const emails = postEmails(this.env)
    /** @type {{ since: string | null, recent: import('../lib/newsletter/posts').PostEmailRow[] } | { error: string }} */
    let posts
    try {
      posts = { since: await emails.start(), recent: await emails.recent(20) }
    } catch (error) {
      // Before migration 0005 is applied the table isn't there.
      posts = { error: error instanceof Error ? error.message : 'error' }
    }
    return {
      ...state,
      live: state.on && kitStatus.configured,
      log: await switchLog(db, 10),
      kit: kitStatus,
      // The per-post emails: the start time and the latest rows ('claimed' = check Kit by hand).
      posts,
    }
  }

  /**
   * Turns the newsletter on or off; logged with the owner's login.
   * @param {boolean} on
   * @param {string} actor
   */
  async setSwitch(on, actor) {
    if (typeof on !== 'boolean') throw new Error('on must be a boolean')
    if (typeof actor !== 'string' || !actor) throw new Error('actor required')
    return setSwitch(this.env.WAITLIST_DB, on, { by: actor.slice(0, 100) })
  }

  /** Kit's setup check, read-only: account, forms, tags. Null without a key. */
  async diagnostics() {
    const kit = kitClient({ apiKey: this.env.KIT_API_KEY })
    return kit ? kit.diagnostics() : null
  }
}

/**
 * Sends the next batches of the announcements that are due; a refusal or a
 * stop is a warning in the logs and in Sentry, so the owner sees it.
 * @param {Env} env
 */
async function runAnnouncements(env) {
  const reports = await announcements(env).run()
  for (const report of reports) {
    console.log(JSON.stringify({ message: 'announcement run', ...report }))
    for (const message of announcementAlerts(report)) Sentry.captureMessage(message, 'warning')
  }
}

/** @param {Env} env */
const postEmails = (env) =>
  new PostEmails({
    db: env.WAITLIST_DB,
    kit: kitClient({ apiKey: env.KIT_API_KEY }),
    posts: sanityPosts(),
    // The cron has no Cloudflare context, so the binding is handed over.
    notify: (draft) => sendDraftNotice(draft, /** @type {{ MAILROOM?: import('../lib/email/send').MailroomBinding }} */ (env).MAILROOM),
  })

/**
 * Drafts the newsletter email of a new blog post, if there is one, and tells
 * the owner (lib/newsletter/posts.ts). Anything that went wrong or was skipped
 * goes to Sentry as a warning, so the owner sees it (worker/alerts.js).
 * @param {Env} env
 */
async function runPostEmails(env) {
  const report = await postEmails(env).run()
  console.log(JSON.stringify({ message: 'newsletter post run', ...report }))
  for (const message of postEmailAlerts(report)) Sentry.captureMessage(message, 'warning')
}

/**
 * Refreshes the pages for a scheduled post whose date has just come
 * (lib/blog-release.ts).
 * @param {Env} env
 */
async function runPostReleases(env) {
  const self = env.WORKER_SELF_REFERENCE
  if (!self) return
  const released = await releaseDuePosts({
    send: (url, init) => self.fetch(url, init),
    secret: env.SANITY_WEBHOOK_SECRET,
    siteUrl: SITE,
  })
  if (released.length) console.log(JSON.stringify({ message: 'scheduled posts released', released }))
}

/**
 * The pages Cloudflare's cache sits in front of (wrangler.jsonc "exports"):
 * a hit is answered without running this code at all. The default entrypoint
 * below sends only cacheable requests here (worker/edge-cache.js).
 * @extends {WorkerEntrypoint<Env>}
 */
export class CachedPages extends WorkerEntrypoint {
  /** @param {Request} request */
  async fetch(request) {
    const response = withImageCacheControl(request, await openNext.fetch(request, this.env, this.ctx))
    return forBrowsers(request, forEdge(response))
  }

  /**
   * Empties the edge cache (a purge only reaches the entrypoint that calls
   * it). Called by app/api/sanity/revalidate after a publish.
   */
  async purgeEverything() {
    const ctx = /** @type {ExecutionContext & { cache: { purge(options: { purgeEverything: true }): Promise<unknown> } }} */ (this.ctx)
    return ctx.cache.purge({ purgeEverything: true })
  }
}

/**
 * Everything that never comes from the edge cache: the contact form's flood
 * limit, the videos' byte ranges, and the pages for drafts and revalidations.
 * @param {Request} request
 * @param {Env} env
 * @param {ExecutionContext} ctx
 */
async function uncached(request, env, ctx) {
  const { pathname } = new URL(request.url)
  // A flood of contact posts is turned away here, before any of it reaches
  // Turnstile, the rate-limit counters or Next. The form shows its own message for a bare 429.
  if (request.method === 'POST' && pathname === '/api/contact') {
    const ip = request.headers.get('cf-connecting-ip') ?? 'unknown'
    const { success } = await env.CONTACT_RATE_LIMITER.limit({ key: ip })
    if (!success) {
      // The portfolio's form reads this answer across sites (lib/security/contactSite.ts).
      const cors = request.headers.get('origin') === PORTFOLIO_ORIGIN ? portfolioCorsHeaders : {}
      return new Response('Too many requests', { status: 429, headers: { 'Retry-After': '60', ...cors } })
    }
  }
  if (MEDIA.test(pathname)) {
    const response = await fetchWithRanges(request, env.ASSETS)
    // A missing video gets the site's own 404 page.
    if (response.status !== 404) return response
  }
  return forBrowsers(request, withImageCacheControl(request, await openNext.fetch(request, env, ctx)))
}

const worker = {
  /**
   * @param {Request} request
   * @param {Env} env
   * @param {ExecutionContext & { exports: { CachedPages: { fetch(request: Request): Promise<Response> } } }} ctx
   */
  async fetch(request, env, ctx) {
    const { pathname } = new URL(request.url)
    if (pathname === '/healthz') return health()
    // The browser's Sentry envelopes (lib/sentry/tunnel.ts), forwarded here
    // rather than through Next: about 200 ms of CPU each there, next to none here.
    if (pathname === TUNNEL_PATH && request.method === 'POST' && env.SENTRY_DSN) {
      // Far above what one visitor's browser sends (a replay part every five seconds, and the odd error);
      // the SDK takes a 429 as "wait a minute".
      const { success } = await env.SENTRY_RELAY_RATE_LIMITER.limit({ key: rateLimitIpKey(request.headers.get('cf-connecting-ip') ?? 'unknown') })
      if (!success) return new Response(null, { status: 429, headers: { 'Retry-After': '60' } })
      return forwardEnvelope(request, env.SENTRY_DSN)
    }
    // File-like paths that are not routes (scanners: /config.json, /.s3cfg,
    // /www.zip) get a plain 404 here, before Next. The videos are left to
    // uncached(), which answers their byte ranges.
    if (!MEDIA.test(pathname)) {
      const missing = missingFileResponse(request)
      if (missing) return missing
    }
    const refused = refuseGameOrigin(request, env.APP_ENV)
    if (refused) return refused
    if (mayUseEdgeCache(request, EDGE_CACHE_SITE)) return ctx.exports.CachedPages.fetch(forCache(request))
    return uncached(request, env, ctx)
  },

  /**
   * The Cron Triggers (wrangler.jsonc). Every 15 minutes: the next batch of
   * an announcement that is sending (lib/announce/service.ts), the
   * newsletter draft of a new blog post, made in Kit and never scheduled
   * (lib/newsletter/posts.ts), and a scheduled post's appearance on the site
   * (lib/blog-release.ts). Daily: deletes what has expired in both
   * databases (lib/retention.ts; counts only in the log).
   * @param {ScheduledController} controller
   * @param {Env} env
   */
  async scheduled(controller, env) {
    if (controller.cron === ANNOUNCE_CRON) {
      // Each runs whatever happens to the others; a failure still fails the run.
      const results = await Promise.allSettled([runAnnouncements(env), runPostEmails(env), runPostReleases(env)])
      const [first, ...others] = results.filter((r) => r.status === 'rejected').map((r) => r.reason)
      // Sentry reports the one thrown; any other is reported here.
      for (const error of others) Sentry.captureException(error)
      if (first) throw first
      return
    }
    const deleted = await purgeExpired({ waitlist: env.WAITLIST_DB, analytics: env.ANALYTICS_DB })
    console.log(JSON.stringify({ message: 'retention cleanup', deleted }))
  },
}

// Server errors and traces, as sentry.server.config.ts sets them up under
// `next start` (on Workers that file only passes on the release). Inert until
// SENTRY_DSN is set (wrangler.jsonc vars).
export default Sentry.withSentry(
  (/** @type {{ SENTRY_DSN?: string }} */ env) => ({
    dsn: env.SENTRY_DSN,
    enabled: !!env.SENTRY_DSN,
    dataCollection: dataCollection(),
    tracesSampleRate: 0.1,
    beforeSend: scrubEvent,
    beforeSendSpan: scrubSpan,
  }),
  worker,
)
