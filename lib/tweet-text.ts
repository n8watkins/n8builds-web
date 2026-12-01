/**
 * Pure helpers for the X post card (components/blog/tweet-card.tsx), so the
 * unit tests need no renderer: the post text split into plain and link-styled
 * parts, and the small number, date and duration formats.
 */

export type TextSegment = { text: string; link: boolean }

type Indices = [number, number]
type Entities = {
  hashtags?: { indices: Indices; text: string }[]
  symbols?: { indices: Indices; text: string }[]
  user_mentions?: { indices: Indices }[]
  urls?: { indices: Indices; display_url: string; expanded_url: string }[]
}

const STATUS_URL = /^https?:\/\/(?:www\.)?(?:x|twitter)\.com\/[^/]+\/status\/(\d+)/

/**
 * The visible text of a post as plain and link-styled parts.
 *
 * X's indices count code points, not UTF-16 units, so emoji must not shift
 * them. The display range drops the leading reply mentions and the trailing
 * media link, links show their short display text, and the link to the quoted
 * post (`quotedId`) is dropped, as on x.com where the quote box replaces it.
 */
export function tweetSegments(
  text: string,
  range: Indices | undefined,
  entities: Entities | undefined,
  quotedId?: string,
  truncated = false,
): TextSegment[] {
  const chars = Array.from(text)
  const [start, end] = range ?? [0, chars.length]
  type Mark = { from: number; to: number; replacement?: string }
  const marks: Mark[] = []
  for (const e of [...(entities?.hashtags ?? []), ...(entities?.symbols ?? []), ...(entities?.user_mentions ?? [])]) {
    marks.push({ from: e.indices[0], to: e.indices[1] })
  }
  for (const u of entities?.urls ?? []) {
    const status = STATUS_URL.exec(u.expanded_url)?.[1]
    marks.push({ from: u.indices[0], to: u.indices[1], replacement: quotedId && status === quotedId ? '' : u.display_url })
  }
  marks.sort((a, b) => a.from - b.from)

  const out: TextSegment[] = []
  const push = (value: string, link: boolean) => {
    if (!value) return
    const last = out[out.length - 1]
    if (last && last.link === link) last.text += value
    else out.push({ text: value, link })
  }
  let at = start
  for (const m of marks) {
    if (m.from < at || m.to > end) continue
    push(chars.slice(at, m.from).join(''), false)
    push(m.replacement ?? chars.slice(m.from, m.to).join(''), m.replacement !== '')
    at = m.to
  }
  push(chars.slice(at, end).join(''), false)
  const last = out[out.length - 1]
  if (last) last.text = last.text.trimEnd()
  const shown = out.filter((s) => s.text)
  // A cut-off long post ends with an ellipsis, so it does not read as a finished sentence.
  if (truncated && shown.length) {
    const tail = shown[shown.length - 1]
    if (tail.link) shown.push({ text: TRUNCATION_MARK, link: false })
    else tail.text += TRUNCATION_MARK
  }
  return shown
}

export const TRUNCATION_MARK = '\u2026'

/**
 * Whether X's public data cut the post short. The syndication payload carries
 * the first ~280 characters of a long post and flags the rest with `note_tweet`
 * (an id only, with no text), so that flag is the signal.
 */
export const isTruncated = (tweet: { note_tweet?: unknown }): boolean => Boolean(tweet.note_tweet)

/** 4421 becomes "4.4K", 1532 "1.5K", 212 "212", 2100000 "2.1M" (X's short form). */
export function formatCount(n: number): string {
  const short = (value: number, unit: string) => `${(Math.floor(value * 10) / 10).toString()}${unit}`
  if (n >= 1_000_000) return short(n / 1_000_000, 'M')
  if (n >= 10_000) return `${Math.floor(n / 1000)}K`
  if (n >= 1000) return short(n / 1000, 'K')
  return String(n)
}

/** "Nov 25, 2026" in UTC: the server does not know the reader's time zone, so no clock time. */
export function formatPostDate(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
}

/** "Nov 24", or "Nov 24, 2025" when the post is not from the current year (as x.com shows a quoted post). */
export function formatShortDate(iso: string, now: Date = new Date()): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const sameYear = d.getUTCFullYear() === now.getUTCFullYear()
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', ...(sameYear ? {} : { year: 'numeric' }), timeZone: 'UTC' })
}

/** 22000 becomes "0:22", 75000 "1:15", 3725000 "1:02:05". */
export function formatDuration(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = String(total % 60).padStart(2, '0')
  return h ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`
}
