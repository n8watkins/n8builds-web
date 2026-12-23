import { beforeEach, describe, expect, it, vi } from 'vitest'
import { RELEASE_WINDOW_MS, justDue, releaseDuePosts } from '@/lib/blog-release'
import { isDue } from '@/lib/post-date'
import { SIGNATURE_HEADER_NAME, verifySanitySignature } from '@/lib/sanity-revalidate'

/**
 * A post dated in the future is scheduled: no read in lib/sanity.ts returns it
 * before its time (and so no page, list, feed, sitemap or share image can), and
 * the Worker's cron refreshes the site when the time comes (lib/blog-release.ts).
 */

const NOW = new Date('2026-12-22T12:00:00.000Z')

const stored = vi.hoisted(() => ({ posts: [] as { slug: { current: string }; publishedAt?: string }[], preview: false }))

vi.mock('@sanity/client', () => {
  // Stands in for the dataset: a slug query gets that post, any other the whole list.
  const fetch = async (_query: string, params: { slug?: string }) =>
    params.slug === undefined ? stored.posts : (stored.posts.find((p) => p.slug.current === params.slug) ?? null)
  return { createClient: () => ({ fetch, withConfig: () => ({ fetch }) }) }
})
vi.mock('@/lib/preview', () => ({ isPreview: async () => stored.preview }))

const post = (slug: string, publishedAt?: string) => ({ _id: slug, title: slug, slug: { current: slug }, publishedAt })
const slugs = (posts: { slug: { current: string } }[]) => posts.map((p) => p.slug.current)

async function sanity() {
  vi.stubEnv('NEXT_PUBLIC_SANITY_PROJECT_ID', 'abgyc32w')
  return import('@/lib/sanity')
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(NOW)
  stored.preview = false
  stored.posts = [post('future', '2026-12-23T09:00:00.000Z'), post('past', '2026-12-20T09:00:00.000Z'), post('undated')]
  return () => {
    vi.useRealTimers()
  }
})

describe('isDue', () => {
  it('is true from the instant of the date, and for a post with no date', () => {
    expect(isDue('2026-12-22T11:59:59.000Z', NOW)).toBe(true)
    expect(isDue(NOW.toISOString(), NOW)).toBe(true)
    expect(isDue('2026-12-22T12:00:01.000Z', NOW)).toBe(false)
    expect(isDue(undefined, NOW)).toBe(true)
    expect(isDue(null, NOW)).toBe(true)
  })
})

describe('the site reads', () => {
  it('leave a future-dated post out of every list, the feed, the teaser and its own page', async () => {
    const s = await sanity()
    const shown = ['past', 'undated']
    expect(slugs(await s.getAllPosts())).toEqual(shown)
    expect(slugs(await s.getFeedPosts())).toEqual(shown)
    expect(slugs(await s.getRecentPosts(1))).toEqual(['past'])
    expect(slugs(await s.getRelatedPosts('undated'))).toEqual(['past'])
    const teaser = await s.getNotionsTeaser(4)
    expect(teaser.total).toBe(2)
    expect(slugs(teaser.recent)).toEqual(shown)
    expect(await s.getPostBySlug('future')).toBeNull()
    expect((await s.getPostBySlug('past'))?.slug.current).toBe('past')
    expect((await s.getPostBySlug('undated'))?.slug.current).toBe('undated')
    expect(await s.getPostBySlug('no-such-post')).toBeNull()
  })

  it('show it once its time has come, from the same stored answer', async () => {
    const s = await sanity()
    vi.setSystemTime(new Date('2026-12-23T09:00:00.000Z'))
    expect(slugs(await s.getAllPosts())).toEqual(['future', 'past', 'undated'])
    expect((await s.getPostBySlug('future'))?.slug.current).toBe('future')
  })

  it('show it in a draft preview', async () => {
    const s = await sanity()
    vi.stubEnv('SANITY_VIEWER_TOKEN', 'viewer')
    stored.preview = true
    expect(slugs(await s.getAllPosts())).toEqual(['future', 'past', 'undated'])
    expect(slugs(await s.getRecentPosts(1))).toEqual(['future'])
    expect((await s.getPostBySlug('future'))?.slug.current).toBe('future')
  })

  it('keep it hidden when draft mode is on but there is no token to read drafts with', async () => {
    const s = await sanity()
    stored.preview = true
    expect(await s.getPostBySlug('future')).toBeNull()
  })
})

describe('the release', () => {
  const at = (ms: number) => new Date(NOW.getTime() - ms).toISOString()

  it('picks the posts whose date passed within the window', () => {
    const posts = [
      { slug: 'ahead', publishedAt: at(-60_000) },
      { slug: 'just', publishedAt: at(60_000) },
      { slug: 'old', publishedAt: at(RELEASE_WINDOW_MS) },
      { slug: 'undated' },
    ]
    expect(justDue(posts, NOW).map((p) => p.slug)).toEqual(['just'])
  })

  it('asks the site for a refresh, signed as Sanity’s webhook signs', async () => {
    const send = vi.fn<(url: string, init: { method: string; headers: Record<string, string>; body: string }) => Promise<Response>>(
      async () => new Response('{}')
    )
    const released = await releaseDuePosts({
      posts: async () => [{ slug: 'just', publishedAt: at(60_000) }],
      send,
      secret: 'the-secret',
      siteUrl: 'https://n8builds.dev',
      now: NOW,
    })
    expect(released).toEqual(['just'])
    const [url, init] = send.mock.calls[0]
    expect(url).toBe('https://n8builds.dev/api/sanity/revalidate')
    expect(JSON.parse(init.body)).toEqual({ _type: 'post', slug: 'just' })
    expect(await verifySanitySignature(init.body, init.headers[SIGNATURE_HEADER_NAME], 'the-secret', NOW.getTime())).toEqual({ ok: true })
  })

  it('does nothing when no date just passed, and needs no secret for that', async () => {
    const send = vi.fn()
    expect(await releaseDuePosts({ posts: async () => [], send, secret: undefined, siteUrl: 'https://n8builds.dev', now: NOW })).toEqual([])
    expect(send).not.toHaveBeenCalled()
  })

  it('fails loudly when it cannot refresh', async () => {
    const posts = async () => [{ slug: 'just', publishedAt: at(60_000) }]
    const run = (secret: string | undefined, status: number) =>
      releaseDuePosts({ posts, send: async () => new Response('', { status }), secret, siteUrl: 'https://n8builds.dev', now: NOW })
    await expect(run(undefined, 200)).rejects.toThrow('SANITY_WEBHOOK_SECRET')
    await expect(run('s', 401)).rejects.toThrow('answered 401')
  })
})
