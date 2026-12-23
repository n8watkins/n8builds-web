import type { D1Database } from '@/lib/db'
import { logger } from '@/lib/logger'
import type { IssueDesign, PostEmail } from '@/lib/newsletter/issue'
import { KitError, type KitClient } from '@/lib/newsletter/kit'
import { readSwitch } from '@/lib/newsletter/switch'
import { topicTags } from '@/lib/newsletter/topics'
import { isDue } from '@/lib/post-date'

/**
 * The per-post newsletter email (docs/DECISIONS.md "Every new post is
 * emailed", owner, 2026-12-01): each new N8's Notions post becomes one Kit
 * broadcast, scheduled by the 15-minute cron (worker/index.js), with nothing
 * for the owner to do. Kit's own RSS automation is paid; this is the free way.
 *
 * The rules, in the order they protect subscribers:
 *
 * - Only posts that newly go live, never one that was there before. The
 *   first run with the newsletter on (and the first after each time it is
 *   turned back on) is a baseline: every post published at that moment gets a
 *   settled row ('existing') and nothing is sent. From then on a published
 *   post without a row is one that went live since the run before
 *   (SETTLED_KEY), which is how the site knows when that was: Sanity keeps no
 *   such time, and the typed publishedAt can be days off.
 * - When in doubt, no email. An unpublished post can't be seen, so one that
 *   comes back may look new. The typed date is only overruled for a post that
 *   was both created and dated after the baseline (judge); any other has to
 *   be dated within MAX_POST_AGE_MS, and one created or dated before the
 *   feature began ('posts_since') never goes. A post under an address that
 *   already had its row is the same post again.
 * - A skipped post is reported to the owner (worker/index.js), once: he can
 *   still send it by hand in Kit.
 * - Exactly once. A post is claimed in newsletter_post_emails (unique on its
 *   Sanity _id) before Kit is called, and Kit's broadcast id is stored after.
 *   A claimed post is never tried again: not after a crash between the two
 *   (the row stays 'claimed' for the owner to check in Kit), not after a
 *   refusal or timeout ('failed'), not when the post is edited or republished.
 * - A typo window and a set time. Kit sends it at the next weekday 7:00 AM
 *   Pacific at least an hour after it was published and found (sendAtFor);
 *   until then the owner can fix or cancel it in Kit.
 * - No flood. At most one broadcast per run, DAILY_CAP claimed in any 24
 *   hours, and DAILY_CAP sent on any one day: posts from a weekend all wait
 *   for Monday, so a third one for the same morning moves to the next
 *   weekday. A post that went live more than MAX_POST_AGE_MS before its turn
 *   comes (when it would be claimed, not when it is sent) is skipped.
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
 * The hour of day emails go out, in SEND_ZONE, on SEND_WEEKDAYS (owner,
 * 2026-12-01: weekdays at 7 AM Pacific, his Kit default sending time). Set
 * it to null to send MIN_GAP_MS after publishing instead, any day.
 */
export const SEND_LOCAL_HOUR: number | null = 7
export const SEND_ZONE = 'America/Los_Angeles'
/** The days emails go out, as Date.getUTCDay() numbers of the SEND_ZONE date: Monday (1) to Friday (5). */
export const SEND_WEEKDAYS: readonly number[] = [1, 2, 3, 4, 5]
/**
 * At most this many broadcasts claimed in any 24 hours, whatever their
 * outcome, and at most this many sent on any one SEND_ZONE day (a third post
 * for a full day moves on to the next slot).
 */
export const DAILY_CAP = 2
/** A post live for longer than this when its turn comes is skipped (an outage or a bulk publish never sends stale posts). */
export const MAX_POST_AGE_MS = 3 * 24 * 60 * 60 * 1000
/** The Kit tags whose subscribers get a post: the "Everything" and "n8 Notions" topics. */
export const POST_TAGS = topicTags(['everything', 'notions'])
/** The newsletter_settings key holding the start time. */
export const SINCE_KEY = 'posts_since'
/** The key holding when the last baseline was taken. */
export const BASELINE_KEY = 'posts_baseline'
/** The key holding the last run that left no published post without a row: a post without one went live after it. */
export const SETTLED_KEY = 'posts_settled'
/** A post still 'claimed' after this long is stuck: the run that claimed it never heard back from Kit. */
export const STUCK_AFTER_MS = 30 * 60 * 1000

const DAY_MS = 24 * 60 * 60 * 1000

/**
 * Which email a new post gets: 'plain' is renderPostEmail below, what
 * subscribers get today. The redesigned ones ('issue', 'letter', 'digest':
 * lib/newsletter/issue.ts) wait for the owner's pick; each also needs the id
 * of its template in Kit, so turning one on reads
 * `{ design: 'issue', templateId: 123 }` (docs/DECISIONS.md "The per-post
 * email, redesigned").
 */
export const POST_EMAIL = { design: 'plain' } as PostEmailChoice
export type PostEmailChoice = { design: 'plain' } | { design: IssueDesign; templateId: number }

/** What the email needs from a post (the same fields as POST_CARD in lib/sanity.ts). */
export type NewsletterPost = {
  _id: string
  title: string
  slug: string
  publishedAt: string
  excerpt?: string | null
  coverUrl?: string | null
  coverAlt?: string | null
  /** When the document was created in the Studio, as a draft. Kept when it is published, unpublished and published again. */
  createdAt?: string | null
}

/** Every published post, whatever its date. */
export type PostSource = () => Promise<NewsletterPost[]>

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

/**
 * Why a post was not emailed:
 * - existing: it was live at a baseline
 * - before_start: created or dated before the per-post emails began (or dated before the switch was last turned on)
 * - too_old: it waited, or is dated, too long ago
 * - same_address: another post had this address before
 * - no_audience: no one has picked posts in Kit yet
 */
export type SkipReason = 'existing' | 'before_start' | 'too_old' | 'same_address' | 'no_audience'
export type SkippedPost = { postId: string; slug: string; reason: SkipReason }

type PostRunOutcome =
  | { state: 'capped' }
  | { state: 'error'; error: string }
  | { state: 'idle' }
  | { state: 'scheduled'; postId: string; slug: string; broadcastId: string; sendAt: string }
  | { state: 'failed'; postId: string; slug: string; error: string }

export type PostRunReport =
  | { state: 'off'; reason: 'no_key' | 'switch_off' | 'switch_unreadable' }
  /** `skipped` and `stuck` (slugs) hold only what this run found: each post is in one report, once. */
  | (PostRunOutcome & { since: string; skipped: SkippedPost[]; stuck: string[] })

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

export type SendSchedule = { hour?: number | null; zone?: string; weekdays?: readonly number[] }

/**
 * The first send slot at or after `earliest`: SEND_LOCAL_HOUR:00 in SEND_ZONE
 * on one of SEND_WEEKDAYS. With the hour null, `earliest` itself.
 */
export function nextSendSlot(earliest: number, { hour = SEND_LOCAL_HOUR, zone = SEND_ZONE, weekdays = SEND_WEEKDAYS }: SendSchedule = {}): Date {
  if (hour === null) return new Date(earliest)
  const local = new Date(wallClockMs(earliest, zone))
  // Eight days always reach an allowed weekday's slot after `earliest`.
  for (let days = 0; days <= 8; days++) {
    const date = new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate() + days))
    if (!weekdays.includes(date.getUTCDay())) continue
    const at = zonedHour(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), hour, zone)
    if (at >= earliest) return new Date(at)
  }
  throw new Error('no send weekday configured')
}

/**
 * When Kit should send a post's email: the first weekday SEND_LOCAL_HOUR:00
 * in SEND_ZONE at least MIN_GAP_MS after the later of publishedAt and now
 * (Tuesday 05:00 Pacific: Tuesday 07:00; Tuesday 06:30: Wednesday 07:00;
 * Friday 14:00 or any time at the weekend: Monday 07:00). With
 * SEND_LOCAL_HOUR null, simply MIN_GAP_MS after that.
 */
export function sendAtFor(publishedAt: string, now: Date, schedule: SendSchedule = {}): Date {
  const published = Date.parse(publishedAt)
  return nextSendSlot(Math.max(Number.isFinite(published) ? published : 0, now.getTime()) + MIN_GAP_MS, schedule)
}

/** The SEND_ZONE calendar day an instant falls on, as [start, end) instants. */
export function sendDay(instant: Date, zone = SEND_ZONE): { start: Date; end: Date } {
  const local = new Date(wallClockMs(instant.getTime(), zone))
  const [y, m, d] = [local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate()]
  return { start: new Date(zonedHour(y, m, d, 0, zone)), end: new Date(zonedHour(y, m, d + 1, 0, zone)) }
}

/** The next slot after a full send day: the next allowed slot, or (with no send hour) the same time a day later. */
function slotAfterFullDay(sendAt: Date, dayEnd: Date, schedule: SendSchedule = {}): Date {
  const hour = schedule.hour === undefined ? SEND_LOCAL_HOUR : schedule.hour
  return hour === null ? new Date(sendAt.getTime() + DAY_MS) : nextSendSlot(dayEnd.getTime(), schedule)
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

/**
 * The email the cron hands Kit. A redesigned one reads more of the post from
 * Sanity; the post is already claimed by then, so if that read fails it still
 * goes out, as the plain one in Kit's default template.
 */
export async function postEmail(post: NewsletterPost, choice = POST_EMAIL): Promise<PostEmail & { templateId?: number }> {
  if (choice.design === 'plain') return renderPostEmail(post)
  try {
    const { renderIssueEmail, sanityIssueContent } = await import('@/lib/newsletter/issue')
    return { ...renderIssueEmail(await sanityIssueContent(post), choice.design), templateId: choice.templateId }
  } catch (error) {
    logger.error('Newsletter posts: the designed email failed, sending the plain one:', error instanceof Error ? error.message : 'error')
    return renderPostEmail(post)
  }
}

const SANITY_PROJECT = 'abgyc32w'
const SANITY_DATASET = 'production'
const SANITY_API = `https://${SANITY_PROJECT}.api.sanity.io/v2024-07-01/data/query/${SANITY_DATASET}`

/** A post's fields as the email reads them: the cron and the email preview (/preview/newsletter-email) share them. */
export const POST_FIELDS = `{
    _id, title, "slug": slug.current, publishedAt,
    "excerpt": coalesce(excerpt, seo.metaDescription),
    "coverUrl": coverImage.asset->url,
    "coverAlt": coverImage.alt
  }`

// Every published post, with no filter and no limit: a post left out here would look new once it showed up.
const POSTS_QUERY = `*[_type == "post"] | order(_createdAt asc)${POST_FIELDS.replace('_id,', '_id, "createdAt": _createdAt,')}`

const RECENT_POSTS_QUERY = `*[_type == "post" && defined(slug.current) && defined(publishedAt)]
  | order(publishedAt desc)[0...50]${POST_FIELDS}`

export async function sanityQuery<T = NewsletterPost>(f: typeof globalThis.fetch, query: string, vars: Record<string, string> = {}): Promise<T[]> {
  const params = new URLSearchParams({ query, perspective: 'published' })
  for (const [k, v] of Object.entries(vars)) params.set(`$${k}`, JSON.stringify(v))
  const res = await f(`${SANITY_API}?${params}`, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(10_000) })
  if (!res.ok) throw new Error(`sanity query ${res.status}`)
  const data = (await res.json()) as { result?: unknown }
  if (!Array.isArray(data?.result)) throw new Error('sanity query: no result')
  return data.result as T[]
}

/**
 * The newest published posts (up to 50), newest first, with the same fields and the same
 * published-only read as the cron: for the email preview, which renders them with renderPostEmail.
 * Read-only; nothing is claimed or sent.
 */
export async function sanityRecentPosts(f: typeof globalThis.fetch = (input, init) => globalThis.fetch(input, init)): Promise<NewsletterPost[]> {
  return (await sanityQuery(f, RECENT_POSTS_QUERY)).filter(isPost).filter((p) => isDue(p.publishedAt))
}

/**
 * The posts from Sanity's public API: published documents only (the
 * `published` perspective, no token), never through Next's cache. Its own
 * query rather than lib/sanity.ts, which needs a Next request and throws at
 * import outside the build; the field names are the same as its POST_CARD.
 */
export function sanityPosts(f: typeof globalThis.fetch = (input, init) => globalThis.fetch(input, init)): PostSource {
  return () => sanityQuery(f, POSTS_QUERY)
}

type Published = Pick<NewsletterPost, '_id'> & Partial<NewsletterPost>

/** A published document: a draft or a release version never is one. */
const isPublished = (p: unknown): p is Published => {
  const id = (p as Published | null)?._id
  return typeof id === 'string' && id.length > 0 && id.length <= 200 && !id.startsWith('drafts.') && !id.startsWith('versions.')
}

/** A published post with everything an email needs. */
const isPost = (p: unknown): p is NewsletterPost => {
  const post = p as NewsletterPost
  return (
    isPublished(post) &&
    typeof post.title === 'string' &&
    post.title.trim().length > 0 &&
    typeof post.slug === 'string' &&
    post.slug.length > 0 &&
    typeof post.publishedAt === 'string' &&
    Number.isFinite(Date.parse(post.publishedAt))
  )
}

const latest = (a: string, b: string | null): string => (b && Date.parse(b) > Date.parse(a) ? b : a)

/**
 * Whether a published post without a row gets its email: null for yes, or why
 * not. It reached the site after `settled`; the question is whether it is new
 * or an older post that was unpublished and is back.
 */
export function judge(
  post: Pick<NewsletterPost, 'publishedAt' | 'createdAt'>,
  { now, start, since, baseline, settled }: { now: Date; start: string; since: string; baseline: string; settled: string }
): 'before_start' | 'too_old' | null {
  const dated = Date.parse(post.publishedAt)
  // NaN when unknown, and so never after anything below.
  const created = Date.parse(post.createdAt ?? '')
  const recent = (time: number) => now.getTime() - time <= MAX_POST_AGE_MS
  if (dated <= Date.parse(since) || created <= Date.parse(start)) return 'before_start'
  if (recent(dated)) return null
  // Dated further back than that: only a post that can't have existed at the baseline counts from when it went live.
  const isNew = created > Date.parse(baseline) && dated > Date.parse(baseline)
  return isNew && recent(Date.parse(settled)) ? null : 'too_old'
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
    let switchState
    try {
      switchState = await readSwitch(this.db)
    } catch (error) {
      logger.warn('Newsletter posts: switch unreadable:', error instanceof Error ? error.message : error)
      return { state: 'off', reason: 'switch_unreadable' }
    }
    if (!switchState.on) return { state: 'off', reason: 'switch_off' }
    const kit = this.deps.kit
    if (!kit) return { state: 'off', reason: 'no_key' }

    const now = this.now()
    const start = await this.startOrNow(now.toISOString())
    const since = latest(start, switchState.at)
    const stuck = await this.newlyStuck(now)
    const skipped: SkippedPost[] = []
    const outcome = await this.next(kit, { now, start, since }, skipped)
    return { ...outcome, since, skipped, stuck }
  }

  private async next(kit: KitClient, { now, start, since }: { now: Date; start: string; since: string }, skipped: SkippedPost[]): Promise<PostRunOutcome> {
    const nowIso = now.toISOString()
    let found: Published[]
    try {
      found = ((await this.deps.posts()) as unknown[]).filter(isPublished)
    } catch (error) {
      const message = error instanceof Error ? error.message : 'error'
      logger.error('Newsletter posts: reading the posts failed:', message)
      return { state: 'error', error: message.slice(0, 200) }
    }

    const known = await this.known()
    const baseline = await this.setting(BASELINE_KEY)
    if (!baseline || Date.parse(baseline) < Date.parse(since)) {
      // No run was watching before this one, so nothing live now can be told from an older post.
      const existing = found.filter((p) => !known.ids.has(p._id))
      await this.takeBaseline(existing, nowIso)
      logger.notice('Newsletter posts: baseline', JSON.stringify({ posts: existing.length, at: nowIso }))
      // The ones he may have expected an email for.
      const oldest = Math.max(Date.parse(since), now.getTime() - MAX_POST_AGE_MS)
      for (const p of existing) if (isPost(p) && Date.parse(p.publishedAt) > oldest) skipped.push({ postId: p._id, slug: p.slug, reason: 'existing' })
      return { state: 'idle' }
    }

    // A post dated in the future waits for its date: neither the site nor its email shows it before then.
    const fresh = found
      .filter(isPost)
      .filter((p) => !known.ids.has(p._id) && isDue(p.publishedAt, now))
      .sort((a, b) => Date.parse(a.publishedAt) - Date.parse(b.publishedAt))

    const skip = async (post: NewsletterPost, reason: SkipReason) => {
      if (await this.record(post, 'skipped', { error: reason, doneAt: nowIso })) {
        skipped.push({ postId: post._id, slug: post.slug, reason })
        logger.notice('Newsletter posts: skipped', JSON.stringify({ postId: post._id, slug: post.slug, reason }))
      }
    }

    const times = { now, start, since, baseline, settled: (await this.setting(SETTLED_KEY)) ?? baseline }
    const current: NewsletterPost[] = []
    for (const post of fresh) {
      const reason = known.slugs.has(post.slug) ? 'same_address' : judge(post, times)
      if (reason) await skip(post, reason)
      else current.push(post)
    }
    if (current.length === 0) {
      await this.settle(nowIso)
      return { state: 'idle' }
    }

    if ((await this.claimsInLastDay(now)) >= DAILY_CAP) return { state: 'capped' }

    // Who gets it: read-only, the tags are never created here.
    let tagIds: string[]
    try {
      const existing = await kit.existingTagIds(POST_TAGS)
      tagIds = POST_TAGS.map((name) => existing.get(name)).filter((id): id is string => Boolean(id))
    } catch (error) {
      const message = error instanceof KitError ? error.message : 'error'
      logger.error('Newsletter posts: reading the Kit tags failed:', message)
      return { state: 'error', error: message.slice(0, 200) }
    }
    if (tagIds.length === 0) {
      // No one has picked posts or everything yet: a later subscriber must not get these, so they are settled now.
      for (const post of current) await skip(post, 'no_audience')
      await this.settle(nowIso)
      return { state: 'idle' }
    }

    for (const post of current) {
      const slot = await this.openSlot(sendAtFor(post.publishedAt, now))
      if (!slot) return { state: 'capped' }
      const sendAt = slot.toISOString()
      const claim = await this.claim(post, nowIso, slot, now)
      if (claim === 'taken') continue
      if (claim === 'capped') return { state: 'capped' }
      logger.notice('Newsletter posts: claimed', JSON.stringify({ postId: post._id, slug: post.slug, sendAt }))

      const email = await postEmail(post)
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
          templateId: email.templateId,
          tagIds,
        })
        await this.db
          .prepare("UPDATE newsletter_post_emails SET status = 'scheduled', broadcast_id = ?, done_at = ? WHERE post_id = ? AND status = 'claimed'")
          .bind(broadcast.id, this.now().toISOString(), post._id)
          .run()
        logger.notice('Newsletter posts: scheduled', JSON.stringify({ postId: post._id, slug: post.slug, broadcastId: broadcast.id, sendAt }))
        return { state: 'scheduled', postId: post._id, slug: post.slug, broadcastId: broadcast.id, sendAt }
      } catch (error) {
        // KitError messages carry no address (lib/newsletter/kit.ts).
        const message = (error instanceof KitError ? error.message : error instanceof Error ? error.message : 'error').slice(0, 300)
        await this.db
          .prepare("UPDATE newsletter_post_emails SET status = 'failed', error = ?, done_at = ? WHERE post_id = ? AND status = 'claimed'")
          .bind(message, this.now().toISOString(), post._id)
          .run()
        logger.error('Newsletter posts: Kit refused the broadcast:', JSON.stringify({ postId: post._id, slug: post.slug, error: message }))
        return { state: 'failed', postId: post._id, slug: post.slug, error: message }
      }
    }
    return { state: 'idle' }
  }

  /** The newest rows first, for the admin, without the posts a baseline settled. */
  async recent(limit = 20): Promise<PostEmailRow[]> {
    const n = Math.max(1, Math.min(100, Math.floor(Number(limit) || 20)))
    const { results } = await this.db.prepare("SELECT * FROM newsletter_post_emails WHERE error IS NOT 'existing' ORDER BY claimed_at DESC, post_id LIMIT ?").bind(n).all<PostEmailRow>()
    return results
  }

  /** The start time, written once (the first run with the newsletter on); null before that. */
  start(): Promise<string | null> {
    return this.setting(SINCE_KEY)
  }

  /** A time kept in newsletter_settings, or null. */
  private async setting(key: string): Promise<string | null> {
    const row = await this.db.prepare('SELECT v FROM newsletter_settings WHERE k = ?').bind(key).first<{ v: string }>()
    return row && Number.isFinite(Date.parse(row.v)) ? row.v : null
  }

  /** The start time, written now if it isn't yet. */
  private async startOrNow(nowIso: string): Promise<string> {
    await this.db
      .prepare("INSERT INTO newsletter_settings (k, v, updated_at, updated_by) VALUES (?, ?, ?, 'cron') ON CONFLICT (k) DO NOTHING")
      .bind(SINCE_KEY, nowIso, nowIso)
      .run()
    return (await this.start()) ?? nowIso
  }

  /** Sets a time that only ever moves forward, so a slower run at the same moment can't take it back. */
  private forward(key: string, iso: string) {
    return this.db
      .prepare(
        `INSERT INTO newsletter_settings (k, v, updated_at, updated_by) VALUES (?, ?, ?, 'cron')
         ON CONFLICT (k) DO UPDATE SET v = excluded.v, updated_at = excluded.updated_at WHERE excluded.v > newsletter_settings.v`
      )
      .bind(key, iso, iso)
  }

  /** Notes that every post published up to this run has its row, or waits for its future date. */
  private async settle(nowIso: string): Promise<void> {
    await this.forward(SETTLED_KEY, nowIso).run()
  }

  /** Gives every post live now its settled row and notes the time: all of it or, if anything fails, nothing. */
  private async takeBaseline(existing: Published[], nowIso: string): Promise<void> {
    const text = (value: unknown) => (typeof value === 'string' ? value : '')
    await this.db.batch([
      ...existing.map((p) =>
        this.db
          .prepare(
            `INSERT INTO newsletter_post_emails (post_id, slug, title, published_at, status, claimed_at, error, done_at)
             VALUES (?, ?, ?, ?, 'skipped', ?, 'existing', ?) ON CONFLICT (post_id) DO NOTHING`
          )
          .bind(p._id, text(p.slug), text(p.title).slice(0, 300), text(p.publishedAt), nowIso, nowIso)
      ),
      this.forward(BASELINE_KEY, nowIso),
      this.forward(SETTLED_KEY, nowIso),
    ])
  }

  /** The posts left 'claimed' for too long, marked so that each is reported once. Still never tried again. */
  private async newlyStuck(now: Date): Promise<string[]> {
    const { results } = await this.db
      .prepare("UPDATE newsletter_post_emails SET error = 'stuck' WHERE status = 'claimed' AND error IS NULL AND claimed_at < ? RETURNING slug")
      .bind(new Date(now.getTime() - STUCK_AFTER_MS).toISOString())
      .all<{ slug: string }>()
    return results.map((r) => r.slug)
  }

  /** Claims in the last 24 hours that may have reached Kit (every status but skipped). */
  private async claimsInLastDay(now: Date): Promise<number> {
    const row = await this.db
      .prepare("SELECT COUNT(*) AS n FROM newsletter_post_emails WHERE status <> 'skipped' AND claimed_at > ?")
      .bind(new Date(now.getTime() - DAY_MS).toISOString())
      .first<{ n: number }>()
    return row?.n ?? 0
  }

  /** The first slot from `sendAt` on whose day has fewer than DAILY_CAP emails; null if none in two weeks (cannot happen with the claim cap). */
  private async openSlot(sendAt: Date): Promise<Date | null> {
    let slot = sendAt
    for (let tries = 0; tries < 14; tries++) {
      const day = sendDay(slot)
      const row = await this.db
        .prepare("SELECT COUNT(*) AS n FROM newsletter_post_emails WHERE status <> 'skipped' AND send_at >= ? AND send_at < ?")
        .bind(day.start.toISOString(), day.end.toISOString())
        .first<{ n: number }>()
      if ((row?.n ?? 0) < DAILY_CAP) return slot
      slot = slotAfterFullDay(slot, day.end)
    }
    return null
  }

  /** Every post that has its row, by id and by address. */
  private async known(): Promise<{ ids: Set<string>; slugs: Set<string> }> {
    const { results } = await this.db.prepare('SELECT post_id, slug FROM newsletter_post_emails').all<{ post_id: string; slug: string }>()
    return { ids: new Set(results.map((r) => r.post_id)), slugs: new Set(results.map((r) => r.slug)) }
  }

  /**
   * Claims a post before Kit is called. Both caps (claims in 24 hours, sends
   * on the send day) are checked by the insert itself, so two runs at once
   * can't both get past them, and the primary key makes a second claim of
   * the same post a no-op.
   */
  private async claim(post: NewsletterPost, nowIso: string, sendAt: Date, now: Date): Promise<'claimed' | 'taken' | 'capped'> {
    const day = sendDay(sendAt)
    const result = await this.db
      .prepare(
        `INSERT INTO newsletter_post_emails (post_id, slug, title, published_at, status, claimed_at, send_at)
         SELECT ?, ?, ?, ?, 'claimed', ?, ?
         WHERE (SELECT COUNT(*) FROM newsletter_post_emails WHERE status <> 'skipped' AND claimed_at > ?) < ?
           AND (SELECT COUNT(*) FROM newsletter_post_emails WHERE status <> 'skipped' AND send_at >= ? AND send_at < ?) < ?
         ON CONFLICT (post_id) DO NOTHING`
      )
      .bind(
        post._id,
        post.slug,
        post.title.slice(0, 300),
        post.publishedAt,
        nowIso,
        sendAt.toISOString(),
        new Date(now.getTime() - DAY_MS).toISOString(),
        DAILY_CAP,
        day.start.toISOString(),
        day.end.toISOString(),
        DAILY_CAP
      )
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
