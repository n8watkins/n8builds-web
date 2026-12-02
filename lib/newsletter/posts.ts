import type { D1Database } from '@/lib/db'
import { logger } from '@/lib/logger'
import { KitError, type KitClient } from '@/lib/newsletter/kit'
import { readSwitch } from '@/lib/newsletter/switch'
import { topicTags } from '@/lib/newsletter/topics'

/**
 * The per-post newsletter email (docs/DECISIONS.md "Every new post is
 * emailed", owner, 2026-12-01): each new N8's Notions post becomes one Kit
 * broadcast, scheduled by the 15-minute cron (worker/index.js), with nothing
 * for the owner to do. Kit's own RSS automation is paid; this is the free way.
 *
 * The rules, in the order they protect subscribers:
 *
 * - Only new posts. The first run with the newsletter on writes a start time
 *   (newsletter_settings 'posts_since'); a post qualifies only if its
 *   publishedAt is after that and after the switch was last turned on, and
 *   not in the future. Every post live before the feature is never emailed,
 *   and neither is one published while the newsletter was off.
 * - Exactly once. A post is claimed in newsletter_post_emails (unique on its
 *   Sanity _id) before Kit is called, and Kit's broadcast id is stored after.
 *   A claimed post is never tried again: not after a crash between the two
 *   (the row stays 'claimed' for the owner to check in Kit), not after a
 *   refusal or timeout ('failed'), not when the post is edited or republished.
 * - A typo window and a set time. Kit sends it at the next 9:00 AM Pacific
 *   at least an hour after it was published and found (sendAtFor); until
 *   then the owner can fix or cancel it in Kit.
 * - No flood. At most one broadcast per run and DAILY_CAP in any 24 hours
 *   (so at most DAILY_CAP on any one morning, since every claim is at least
 *   MIN_GAP_MS before its send time);
 *   a post older than MAX_POST_AGE_MS by the time its turn comes is skipped.
 * - Only to those who asked for posts: subscribers tagged "Everything" or
 *   "n8 Notions posts". Neither tag in Kit yet means no one could want it:
 *   the post is skipped (no_audience), never sent to the whole list.
 * - Off means nothing: with the switch off or no KIT_API_KEY nothing is read,
 *   claimed or sent.
 *
 * Logs carry the post's id and slug, never an address (Kit keeps those).
 */

export const SITE = 'https://n8builds.dev'
/**
 * The typo window: an email goes at least this long after the later of the
 * post's publishedAt and now (the run that finds it), so the owner can fix
 * or cancel it in Kit first.
 */
export const MIN_GAP_MS = 60 * 60 * 1000
/**
 * The hour of day emails go out, in SEND_ZONE (owner, 2026-12-01: 9 AM
 * Pacific, any day of the week). Set it to null to send MIN_GAP_MS after
 * publishing instead.
 */
export const SEND_LOCAL_HOUR: number | null = 9
export const SEND_ZONE = 'America/Los_Angeles'
/** Broadcasts (claims) in any 24 hours, whatever their outcome. */
export const DAILY_CAP = 2
/** A qualifying post older than this when its turn comes is skipped (an outage or a bulk publish never sends stale posts). */
export const MAX_POST_AGE_MS = 3 * 24 * 60 * 60 * 1000
/** The Kit tags whose subscribers get a post: the "Everything" and "n8 Notions" topics. */
export const POST_TAGS = topicTags(['everything', 'notions'])
/** The newsletter_settings key holding the start time. */
export const SINCE_KEY = 'posts_since'

const DAY_MS = 24 * 60 * 60 * 1000

/** What the email needs from a post (the same fields as POST_CARD in lib/sanity.ts). */
export type NewsletterPost = {
  _id: string
  title: string
  slug: string
  publishedAt: string
  excerpt?: string | null
  coverUrl?: string | null
  coverAlt?: string | null
}

/** The published posts with publishedAt in (since, until], oldest first. */
export type PostSource = (since: string, until: string) => Promise<NewsletterPost[]>

export type PostEmailStatus = 'claimed' | 'scheduled' | 'failed' | 'skipped'

export type PostEmailRow = {
  post_id: string
  slug: string
  title: string
  published_at: string
  status: PostEmailStatus
  claimed_at: string
  send_at: string | null
  broadcast_id: string | null
  error: string | null
  done_at: string | null
}

export type PostRunReport =
  | { state: 'off'; reason: 'no_key' | 'switch_off' | 'switch_unreadable' }
  | { state: 'capped'; since: string }
  | { state: 'error'; since: string; error: string }
  | { state: 'idle'; since: string; skipped: string[] }
  | { state: 'scheduled'; since: string; skipped: string[]; postId: string; slug: string; broadcastId: string; sendAt: string }
  | { state: 'failed'; since: string; skipped: string[]; postId: string; slug: string; error: string }

/** A zone's wall clock at an instant, read as if it were UTC (so wall - instant is the zone's offset). */
function wallClockMs(instant: number, zone: string): number {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' })
      .formatToParts(new Date(instant))
      .map((p) => [p.type, Number(p.value)])
  )
  return Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second)
}

/** The instant a zone's wall clock shows this date and hour (daylight saving included: the offset is read for that day). */
function zonedHour(year: number, month: number, day: number, hour: number, zone: string): number {
  const asUtc = Date.UTC(year, month, day, hour)
  let instant = asUtc - (wallClockMs(asUtc, zone) - asUtc)
  // Once more with the offset at the result, for a day on which the offset changes.
  instant = asUtc - (wallClockMs(instant, zone) - instant)
  return instant
}

/**
 * When Kit should send a post's email: the first SEND_LOCAL_HOUR:00 in
 * SEND_ZONE at least MIN_GAP_MS after the later of publishedAt and now
 * (published at 02:00 Pacific: 09:00 that day; at 08:30 or 14:00: 09:00 the
 * next day). With SEND_LOCAL_HOUR null, simply MIN_GAP_MS after that.
 */
export function sendAtFor(publishedAt: string, now: Date, { hour = SEND_LOCAL_HOUR, zone = SEND_ZONE } = {}): Date {
  const published = Date.parse(publishedAt)
  const earliest = Math.max(Number.isFinite(published) ? published : 0, now.getTime()) + MIN_GAP_MS
  if (hour === null) return new Date(earliest)
  const local = new Date(wallClockMs(earliest, zone))
  for (let days = 0; days <= 2; days++) {
    const at = zonedHour(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate() + days, hour, zone)
    if (at >= earliest) return new Date(at)
  }
  // Unreachable: some day within two has the hour after `earliest`.
  return new Date(earliest)
}

export const postUrl = (slug: string) => `${SITE}/blog/${encodeURIComponent(slug)}`

const escapeHtml = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')

/** Sanity image CDN URLs only (the cover always is one); anything else is left out. */
const safeImage = (url: string | null | undefined) => (url && /^https:\/\/cdn\.sanity\.io\//.test(url) ? url : null)

/**
 * The email: the cover (when there is one), the title, the excerpt and a
 * clear link to the post. Plain HTML that reads the same without CSS: Kit's
 * default Classic template wraps it and adds the unsubscribe link and the
 * postal address itself, so neither is written here.
 */
export function renderPostEmail(post: NewsletterPost) {
  const url = postUrl(post.slug)
  const href = escapeHtml(url)
  const title = escapeHtml(post.title)
  const excerpt = post.excerpt?.trim() ?? ''
  const cover = safeImage(post.coverUrl)
  const coverSrc = cover ? `${cover}?w=1200&h=630&fit=crop&fm=jpg` : null
  const html = [
    ...(coverSrc
      ? [
          `<p><a href="${href}"><img src="${escapeHtml(coverSrc)}" alt="${escapeHtml(post.coverAlt || post.title)}" width="600" style="display:block;width:100%;max-width:600px;height:auto;border:0;" /></a></p>`,
        ]
      : []),
    `<h1><a href="${href}">${title}</a></h1>`,
    ...(excerpt ? [`<p>${escapeHtml(excerpt)}</p>`] : []),
    `<p><a href="${href}"><strong>Read the post on n8builds.dev</strong></a></p>`,
    `<p>Or copy this link: ${href}</p>`,
  ].join('\n')
  const preview = excerpt || `A new post on N8's Notions: ${post.title}`
  return {
    subject: post.title,
    content: html,
    previewText: preview.length > 150 ? `${preview.slice(0, 149).trimEnd()}…` : preview,
    description: `N8's Notions post: ${post.slug} (${post._id})`,
    thumbnailUrl: coverSrc,
    thumbnailAlt: cover ? post.coverAlt || post.title : null,
  }
}

const SANITY_PROJECT = 'abgyc32w'
const SANITY_DATASET = 'production'
const SANITY_API = `https://${SANITY_PROJECT}.api.sanity.io/v2024-07-01/data/query/${SANITY_DATASET}`

const POSTS_QUERY = `*[_type == "post" && defined(slug.current) && defined(publishedAt)
  && dateTime(publishedAt) > dateTime($since) && dateTime(publishedAt) <= dateTime($until)]
  | order(publishedAt asc)[0...20]{
    _id, title, "slug": slug.current, publishedAt,
    "excerpt": coalesce(excerpt, seo.metaDescription),
    "coverUrl": coverImage.asset->url,
    "coverAlt": coverImage.alt
  }`

/**
 * The posts from Sanity's public API: published documents only (the
 * `published` perspective, no token), never through Next's cache. Its own
 * query rather than lib/sanity.ts, which needs a Next request and throws at
 * import outside the build; the field names are the same as its POST_CARD.
 */
export function sanityPosts(f: typeof globalThis.fetch = (input, init) => globalThis.fetch(input, init)): PostSource {
  return async (since, until) => {
    const params = new URLSearchParams({
      query: POSTS_QUERY,
      $since: JSON.stringify(since),
      $until: JSON.stringify(until),
      perspective: 'published',
    })
    const res = await f(`${SANITY_API}?${params}`, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(10_000) })
    if (!res.ok) throw new Error(`sanity query ${res.status}`)
    const data = (await res.json()) as { result?: unknown }
    if (!Array.isArray(data?.result)) throw new Error('sanity query: no result')
    return data.result as NewsletterPost[]
  }
}

const isPost = (p: unknown): p is NewsletterPost => {
  const post = p as NewsletterPost
  return (
    typeof post?._id === 'string' &&
    post._id.length > 0 &&
    post._id.length <= 200 &&
    // A draft or a release version is never a published post.
    !post._id.startsWith('drafts.') &&
    !post._id.startsWith('versions.') &&
    typeof post.title === 'string' &&
    post.title.trim().length > 0 &&
    typeof post.slug === 'string' &&
    post.slug.length > 0 &&
    typeof post.publishedAt === 'string' &&
    Number.isFinite(Date.parse(post.publishedAt))
  )
}

export type PostEmailDeps = {
  db: D1Database
  kit: KitClient | null
  posts: PostSource
  now?: () => Date
}

export class PostEmails {
  private readonly db: D1Database
  private readonly now: () => Date

  constructor(private readonly deps: PostEmailDeps) {
    this.db = deps.db
    this.now = deps.now ?? (() => new Date())
  }

  /** One cron run: schedules at most one new post's email. */
  async run(): Promise<PostRunReport> {
    const kit = this.deps.kit
    if (!kit) return { state: 'off', reason: 'no_key' }
    let switchState
    try {
      switchState = await readSwitch(this.db)
    } catch (error) {
      logger.warn('Newsletter posts: switch unreadable:', error instanceof Error ? error.message : error)
      return { state: 'off', reason: 'switch_unreadable' }
    }
    if (!switchState.on) return { state: 'off', reason: 'switch_off' }

    const now = this.now()
    const nowIso = now.toISOString()
    const since = await this.since(nowIso, switchState.at)

    if ((await this.claimsInLastDay(now)) >= DAILY_CAP) return { state: 'capped', since }

    let found: unknown[]
    try {
      found = await this.deps.posts(since, nowIso)
    } catch (error) {
      const message = error instanceof Error ? error.message : 'error'
      logger.error('Newsletter posts: reading the posts failed:', message)
      return { state: 'error', since, error: message.slice(0, 200) }
    }

    // Checked here again, whatever the source returned: only published posts after the start, none from the future.
    const sinceMs = Date.parse(since)
    const candidates = found
      .filter(isPost)
      .filter((p) => Date.parse(p.publishedAt) > sinceMs && Date.parse(p.publishedAt) <= now.getTime())
      .sort((a, b) => Date.parse(a.publishedAt) - Date.parse(b.publishedAt))
    if (candidates.length === 0) return { state: 'idle', since, skipped: [] }

    const known = await this.knownIds(candidates.map((p) => p._id))
    const fresh = candidates.filter((p) => !known.has(p._id))
    if (fresh.length === 0) return { state: 'idle', since, skipped: [] }

    const skipped: string[] = []
    const skip = async (post: NewsletterPost, reason: 'too_old' | 'no_audience') => {
      if (await this.record(post, 'skipped', { error: reason, doneAt: nowIso })) {
        skipped.push(post._id)
        logger.notice('Newsletter posts: skipped', JSON.stringify({ postId: post._id, slug: post.slug, reason }))
      }
    }

    const current = []
    for (const post of fresh) {
      if (now.getTime() - Date.parse(post.publishedAt) > MAX_POST_AGE_MS) await skip(post, 'too_old')
      else current.push(post)
    }
    if (current.length === 0) return { state: 'idle', since, skipped }

    // Who gets it: read-only, the tags are never created here.
    let tagIds: string[]
    try {
      const existing = await kit.existingTagIds(POST_TAGS)
      tagIds = POST_TAGS.map((name) => existing.get(name)).filter((id): id is string => Boolean(id))
    } catch (error) {
      const message = error instanceof KitError ? error.message : 'error'
      logger.error('Newsletter posts: reading the Kit tags failed:', message)
      return { state: 'error', since, error: message.slice(0, 200) }
    }
    if (tagIds.length === 0) {
      // No one has picked posts or everything yet: a later subscriber must not get these, so they are settled now.
      for (const post of current) await skip(post, 'no_audience')
      return { state: 'idle', since, skipped }
    }

    for (const post of current) {
      const sendAt = sendAtFor(post.publishedAt, now).toISOString()
      const claim = await this.claim(post, nowIso, sendAt, now)
      if (claim === 'taken') continue
      if (claim === 'capped') return { state: 'capped', since }
      logger.notice('Newsletter posts: claimed', JSON.stringify({ postId: post._id, slug: post.slug, sendAt }))

      const email = renderPostEmail(post)
      try {
        const broadcast = await kit.createBroadcast({
          subject: email.subject,
          content: email.content,
          description: email.description,
          previewText: email.previewText,
          public: false,
          publishedAt: post.publishedAt,
          sendAt,
          thumbnailUrl: email.thumbnailUrl,
          thumbnailAlt: email.thumbnailAlt,
          tagIds,
        })
        await this.db
          .prepare("UPDATE newsletter_post_emails SET status = 'scheduled', broadcast_id = ?, done_at = ? WHERE post_id = ? AND status = 'claimed'")
          .bind(broadcast.id, this.now().toISOString(), post._id)
          .run()
        logger.notice('Newsletter posts: scheduled', JSON.stringify({ postId: post._id, slug: post.slug, broadcastId: broadcast.id, sendAt }))
        return { state: 'scheduled', since, skipped, postId: post._id, slug: post.slug, broadcastId: broadcast.id, sendAt }
      } catch (error) {
        // KitError messages carry no address (lib/newsletter/kit.ts).
        const message = (error instanceof KitError ? error.message : error instanceof Error ? error.message : 'error').slice(0, 300)
        await this.db
          .prepare("UPDATE newsletter_post_emails SET status = 'failed', error = ?, done_at = ? WHERE post_id = ? AND status = 'claimed'")
          .bind(message, this.now().toISOString(), post._id)
          .run()
        logger.error('Newsletter posts: Kit refused the broadcast:', JSON.stringify({ postId: post._id, slug: post.slug, error: message }))
        return { state: 'failed', since, skipped, postId: post._id, slug: post.slug, error: message }
      }
    }
    return { state: 'idle', since, skipped }
  }

  /** The newest rows first, for the admin. */
  async recent(limit = 20): Promise<PostEmailRow[]> {
    const n = Math.max(1, Math.min(100, Math.floor(Number(limit) || 20)))
    const { results } = await this.db.prepare('SELECT * FROM newsletter_post_emails ORDER BY claimed_at DESC, post_id LIMIT ?').bind(n).all<PostEmailRow>()
    return results
  }

  /** The start time, written once (the first run with the newsletter on); null before that. */
  async start(): Promise<string | null> {
    const row = await this.db.prepare('SELECT v FROM newsletter_settings WHERE k = ?').bind(SINCE_KEY).first<{ v: string }>()
    return row?.v ?? null
  }

  /** The later of the start time (written now if missing) and the last time the switch was turned on. */
  private async since(nowIso: string, switchedOnAt: string | null): Promise<string> {
    await this.db
      .prepare("INSERT INTO newsletter_settings (k, v, updated_at, updated_by) VALUES (?, ?, ?, 'cron') ON CONFLICT (k) DO NOTHING")
      .bind(SINCE_KEY, nowIso, nowIso)
      .run()
    const start = (await this.start()) ?? nowIso
    const times = [start, switchedOnAt].filter((t): t is string => Boolean(t) && Number.isFinite(Date.parse(t!)))
    return new Date(Math.max(...times.map((t) => Date.parse(t)))).toISOString()
  }

  /** Claims in the last 24 hours that may have reached Kit (every status but skipped). */
  private async claimsInLastDay(now: Date): Promise<number> {
    const row = await this.db
      .prepare("SELECT COUNT(*) AS n FROM newsletter_post_emails WHERE status <> 'skipped' AND claimed_at > ?")
      .bind(new Date(now.getTime() - DAY_MS).toISOString())
      .first<{ n: number }>()
    return row?.n ?? 0
  }

  private async knownIds(ids: string[]): Promise<Set<string>> {
    if (ids.length === 0) return new Set()
    const { results } = await this.db
      .prepare(`SELECT post_id FROM newsletter_post_emails WHERE post_id IN (${ids.map(() => '?').join(', ')})`)
      .bind(...ids)
      .all<{ post_id: string }>()
    return new Set(results.map((r) => r.post_id))
  }

  /**
   * Claims a post before Kit is called. The cap is checked by the insert
   * itself, so two runs at once can't both get past it, and the primary key
   * makes a second claim of the same post a no-op.
   */
  private async claim(post: NewsletterPost, nowIso: string, sendAt: string, now: Date): Promise<'claimed' | 'taken' | 'capped'> {
    const result = await this.db
      .prepare(
        `INSERT INTO newsletter_post_emails (post_id, slug, title, published_at, status, claimed_at, send_at)
         SELECT ?, ?, ?, ?, 'claimed', ?, ?
         WHERE (SELECT COUNT(*) FROM newsletter_post_emails WHERE status <> 'skipped' AND claimed_at > ?) < ?
         ON CONFLICT (post_id) DO NOTHING`
      )
      .bind(post._id, post.slug, post.title.slice(0, 300), post.publishedAt, nowIso, sendAt, new Date(now.getTime() - DAY_MS).toISOString(), DAILY_CAP)
      .run()
    if (result.meta.changes > 0) return 'claimed'
    const exists = await this.db.prepare('SELECT 1 AS x FROM newsletter_post_emails WHERE post_id = ?').bind(post._id).first()
    return exists ? 'taken' : 'capped'
  }

  /** Writes a settled row (a skip). False when the post already has one. */
  private async record(post: NewsletterPost, status: 'skipped', { error, doneAt }: { error: string; doneAt: string }): Promise<boolean> {
    const result = await this.db
      .prepare(
        `INSERT INTO newsletter_post_emails (post_id, slug, title, published_at, status, claimed_at, error, done_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT (post_id) DO NOTHING`
      )
      .bind(post._id, post.slug, post.title.slice(0, 300), post.publishedAt, status, doneAt, error, doneAt)
      .run()
    return result.meta.changes > 0
  }
}
