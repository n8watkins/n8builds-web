import { encodeSignatureHeader } from '@sanity/webhook'
import { sanityQuery } from '@/lib/newsletter/posts'
import { isDue } from '@/lib/post-date'
import { SIGNATURE_HEADER_NAME } from '@/lib/sanity-revalidate'

/**
 * Puts a scheduled post on the site when its date comes. Publishing it already
 * ran Sanity's webhook, while the post was still hidden, and nothing changes in
 * Sanity at the time itself; the pages are cached, so the Worker's cron asks
 * for the same refresh the webhook does (app/api/sanity/revalidate), signed
 * with the same secret. Should this fail, every page still renders afresh
 * within six hours (SANITY_REVALIDATE) and shows the post then.
 */

/** Longer than two cron runs (every 15 minutes), so one missed or failed run is made up by the next. */
export const RELEASE_WINDOW_MS = 35 * 60 * 1000

export type DatedPost = { slug: string; publishedAt?: string | null }

const DATED_POSTS_QUERY = '*[_type == "post" && defined(slug.current) && defined(publishedAt)]{"slug": slug.current, publishedAt}'

export const sanityDatedPosts = () => sanityQuery<DatedPost>((input, init) => globalThis.fetch(input, init), DATED_POSTS_QUERY)

/** The posts whose date passed within the window. */
export function justDue(posts: DatedPost[], now: Date): DatedPost[] {
  const since = new Date(now.getTime() - RELEASE_WINDOW_MS)
  return posts.filter((p) => p.publishedAt && isDue(p.publishedAt, now) && !isDue(p.publishedAt, since))
}

/**
 * Refreshes the site for each post that just came due and returns their slugs.
 * Refreshing twice is harmless, so nothing records what was done.
 */
export async function releaseDuePosts({
  posts = sanityDatedPosts,
  send,
  secret,
  siteUrl,
  now = new Date(),
}: {
  posts?: () => Promise<DatedPost[]>
  /** Delivers the request to this site itself (the Worker's self-reference binding). */
  send: (url: string, init: { method: string; headers: Record<string, string>; body: string }) => Promise<Response>
  secret: string | undefined
  siteUrl: string
  now?: Date
}): Promise<string[]> {
  const due = justDue(await posts(), now)
  if (due.length === 0) return []
  if (!secret) throw new Error('scheduled post: SANITY_WEBHOOK_SECRET is not set, so the pages were not refreshed')
  const url = new URL('/api/sanity/revalidate', siteUrl)
  for (const { slug } of due) {
    const body = JSON.stringify({ _type: 'post', slug })
    const response = await send(url.href, {
      method: 'POST',
      headers: {
        host: url.host,
        'content-type': 'application/json',
        [SIGNATURE_HEADER_NAME]: await encodeSignatureHeader(body, now.getTime(), secret),
      },
      body,
    })
    await response.body?.cancel()
    if (!response.ok) throw new Error(`scheduled post: the refresh for ${slug} answered ${response.status}`)
  }
  return due.map((p) => p.slug)
}
