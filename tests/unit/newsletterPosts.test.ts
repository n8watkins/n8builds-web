import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { kitClient } from '@/lib/newsletter/kit'
import { fakeKit, type FakeKit } from '@/lib/newsletter/kitFake'
import {
  DAILY_CAP,
  MAX_POST_AGE_MS,
  MIN_GAP_MS,
  POST_TAGS,
  PostEmails,
  SEND_LOCAL_HOUR,
  SEND_WEEKDAYS,
  SEND_ZONE,
  renderPostEmail,
  sanityPosts,
  sanityRecentPosts,
  sendAtFor,
  sendDay,
  type NewsletterPost,
  type PostEmailRow,
} from '@/lib/newsletter/posts'
import { setSwitch } from '@/lib/newsletter/switch'
import { testDatabases, type TestDatabases } from './d1'

/**
 * The per-post newsletter email: the cron's run against a real local D1 and
 * an in-memory Kit (lib/newsletter/kitFake.ts). Nothing here reaches Kit or
 * Sanity.
 */

const logged = vi.hoisted(() => ({ info: vi.fn(), notice: vi.fn(), warn: vi.fn(), error: vi.fn() }))
vi.mock('@/lib/logger', () => ({ logger: logged }))

const MIN = 60_000
const HOUR = 60 * MIN
const DAY = 24 * HOUR
const T0 = new Date('2026-12-01T12:00:00.000Z')

let dbs: TestDatabases
beforeAll(async () => {
  dbs = await testDatabases()
})
afterAll(() => dbs.dispose())
beforeEach(async () => {
  await dbs.reset()
  for (const fn of Object.values(logged)) fn.mockReset()
})

const post = (id: string, publishedAt: Date, extra: Partial<NewsletterPost> = {}): NewsletterPost => ({
  _id: id,
  title: `Post ${id}`,
  slug: `post-${id}`,
  publishedAt: publishedAt.toISOString(),
  excerpt: `What ${id} is about.`,
  coverUrl: `https://cdn.sanity.io/images/abgyc32w/production/${id}.png`,
  coverAlt: `Cover of ${id}`,
  ...extra,
})

/**
 * A run's world: a clock, a fake Kit (optionally wrapped to fail), the posts
 * Sanity would return (every post, unfiltered, so the service's own checks
 * are what is tested), and the service.
 */
function setup({ start = T0, tags = POST_TAGS as readonly string[], key = 'kit_test_key' as string | null } = {}) {
  let now = start
  const kit: FakeKit = fakeKit()
  for (const name of tags) kit.addTag(name)
  let failWith: ((path: string) => Response | Error | null) | null = null
  const f: typeof fetch = async (input, init) => {
    const path = new URL(String(input)).pathname
    const failure = failWith?.(path)
    if (failure instanceof Error) throw failure
    if (failure) return failure
    return kit.fetch(input, init)
  }
  const posts: NewsletterPost[] = []
  const service = () =>
    new PostEmails({
      db: dbs.waitlist,
      kit: kitClient({ apiKey: key, base: 'https://kit.test/v4', fetch: f }),
      posts: async () => posts.map((p) => ({ ...p })),
      now: () => now,
    })
  return {
    kit,
    posts,
    run: () => service().run(),
    service,
    at: () => now,
    later: (ms: number) => (now = new Date(now.getTime() + ms)),
    failBroadcasts(make: () => Response | Error) {
      failWith = (path) => (path.endsWith('/broadcasts') ? make() : null)
    },
    heal: () => (failWith = null),
    on: (by = 'owner') => setSwitch(dbs.waitlist, true, { by, now }),
    off: () => setSwitch(dbs.waitlist, false, { by: 'owner', now }),
  }
}

const rows = async () => (await dbs.waitlist.prepare('SELECT * FROM newsletter_post_emails ORDER BY claimed_at, post_id').all<PostEmailRow>()).results
const settingsCount = async () => (await dbs.waitlist.prepare('SELECT COUNT(*) AS n FROM newsletter_settings').first<{ n: number }>())!.n
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })

describe('sendAtFor', () => {
  // Found by the first run after publishing (a few minutes later).
  const at = (published: string, foundAfterMs = 5 * MIN) => sendAtFor(published, new Date(Date.parse(published) + foundAfterMs)).toISOString()

  it('is 7:00 AM Pacific on a weekday, at least an hour after publishing', () => {
    expect([SEND_LOCAL_HOUR, SEND_ZONE, SEND_WEEKDAYS, MIN_GAP_MS]).toEqual([7, 'America/Los_Angeles', [1, 2, 3, 4, 5], HOUR])
    // December is PST (UTC-8): 7:00 PT is 15:00 UTC. 2026-12-01 is a Tuesday.
    expect(at('2026-12-01T13:00:00.000Z')).toBe('2026-12-01T15:00:00.000Z') // Tue 05:00 PT: Tue 07:00
    expect(at('2026-12-01T14:30:00.000Z')).toBe('2026-12-02T15:00:00.000Z') // Tue 06:30 PT: Wed 07:00
    expect(at('2026-12-01T22:00:00.000Z')).toBe('2026-12-02T15:00:00.000Z') // Tue 14:00 PT: Wed 07:00
    expect(at('2026-12-04T22:00:00.000Z')).toBe('2026-12-07T15:00:00.000Z') // Fri 14:00 PT: Mon 07:00
    expect(at('2026-12-05T08:01:00.000Z')).toBe('2026-12-07T15:00:00.000Z') // Sat 00:01 PT: Mon 07:00
    expect(at('2026-12-05T18:00:00.000Z')).toBe('2026-12-07T15:00:00.000Z') // Sat 10:00 PT: Mon 07:00
    expect(at('2026-12-07T07:50:00.000Z')).toBe('2026-12-07T15:00:00.000Z') // Sun 23:50 PT: Mon 07:00
    expect(at('2026-12-07T14:30:00.000Z')).toBe('2026-12-08T15:00:00.000Z') // Mon 06:30 PT: Tue 07:00
    // Exactly an hour before: that morning; a minute less: the next weekday.
    expect(sendAtFor('2026-12-04T14:00:00.000Z', new Date('2026-12-04T14:00:00.000Z')).toISOString()).toBe('2026-12-04T15:00:00.000Z')
    expect(sendAtFor('2026-12-04T14:01:00.000Z', new Date('2026-12-04T14:01:00.000Z')).toISOString()).toBe('2026-12-07T15:00:00.000Z')
  })

  it('counts from now when the post was found late, or is dated earlier', () => {
    // Published Tue 01:00 PT, found at 06:30 PT: not that morning, the next.
    expect(sendAtFor('2026-12-01T09:00:00.000Z', new Date('2026-12-01T14:30:00.000Z')).toISOString()).toBe('2026-12-02T15:00:00.000Z')
    expect(sendAtFor('not a date', new Date('2026-12-02T10:00:00.000Z')).toISOString()).toBe('2026-12-02T15:00:00.000Z')
  })

  it('follows daylight saving', () => {
    // July is PDT (UTC-7): 7:00 PT is 14:00 UTC (Wednesday 2026-07-01).
    expect(at('2026-07-01T12:00:00.000Z')).toBe('2026-07-01T14:00:00.000Z')
    // Spring forward (Sunday 2027-03-14): Friday afternoon PST goes Monday 7:00 PDT.
    expect(at('2027-03-12T22:00:00.000Z')).toBe('2027-03-15T14:00:00.000Z')
    // Fall back (Sunday 2026-11-01): Friday afternoon PDT goes Monday 7:00 PST.
    expect(at('2026-10-30T21:00:00.000Z')).toBe('2026-11-02T15:00:00.000Z')
    // Published in the night of the change itself (01:30 PDT, the first time round).
    expect(at('2026-11-01T08:30:00.000Z')).toBe('2026-11-02T15:00:00.000Z')
  })

  it('refuses a schedule with no weekday', () => {
    expect(() => sendAtFor('2026-12-01T13:00:00.000Z', T0, { weekdays: [] })).toThrow('no send weekday')
  })

  it('finds the Pacific day of a send time, 23 or 25 hours long around daylight saving', () => {
    expect(sendDay(new Date('2026-12-07T15:00:00.000Z'))).toEqual({ start: new Date('2026-12-07T08:00:00.000Z'), end: new Date('2026-12-08T08:00:00.000Z') })
    const fallBack = sendDay(new Date('2026-11-01T20:00:00.000Z'))
    expect(fallBack.end.getTime() - fallBack.start.getTime()).toBe(25 * HOUR)
    const springForward = sendDay(new Date('2027-03-14T20:00:00.000Z'))
    expect(springForward.end.getTime() - springForward.start.getTime()).toBe(23 * HOUR)
  })

  it('is simply MIN_GAP_MS after publishing with no send hour', () => {
    const now = new Date('2026-12-02T10:05:00.000Z')
    expect(sendAtFor('2026-12-02T10:00:00.000Z', now, { hour: null }).toISOString()).toBe('2026-12-02T11:05:00.000Z')
  })
})

describe('renderPostEmail', () => {
  it('has the cover, title, excerpt and a link to the post, as plain HTML', () => {
    const email = renderPostEmail(post('a', T0, { slug: 'my-post', title: 'Hello & <welcome>' }))
    expect(email.subject).toBe('Hello & <welcome>')
    expect(email.content).toContain('<img src="https://cdn.sanity.io/images/abgyc32w/production/a.png?w=1200&amp;h=630&amp;fit=crop&amp;fm=jpg"')
    expect(email.content).toContain('<h1><a href="https://n8builds.dev/blog/my-post">Hello &amp; &lt;welcome&gt;</a></h1>')
    expect(email.content).toContain('<p>What a is about.</p>')
    expect(email.content).toContain('<a href="https://n8builds.dev/blog/my-post"><strong>Read the post on n8builds.dev</strong></a>')
    // Kit's Classic template adds these; the body must not carry its own (or Liquid tags).
    expect(email.content).not.toMatch(/unsubscribe|\{\{/i)
    expect(email.content).not.toMatch(/<style|class=/)
    expect(email.previewText).toBe('What a is about.')
  })

  it('leaves out a missing cover, a non-Sanity image and an empty excerpt', () => {
    expect(renderPostEmail(post('b', T0, { coverUrl: null, excerpt: '' })).content).not.toContain('<img')
    expect(renderPostEmail(post('c', T0, { coverUrl: 'javascript:alert(1)' })).content).not.toContain('<img')
    const email = renderPostEmail(post('d', T0, { excerpt: null }))
    expect(email.content).not.toContain('<p></p>')
    expect(email.previewText).toBe("A new post on N8's Notions: Post d")
  })

  it('keeps the preview text short', () => {
    expect(renderPostEmail(post('e', T0, { excerpt: 'x'.repeat(400) })).previewText.length).toBeLessThanOrEqual(150)
  })
})

describe('PostEmails.run', () => {
  it('does nothing while the switch is off: no start time, no claim, no Kit call', async () => {
    const w = setup()
    w.posts.push(post('new', new Date(T0.getTime() - MIN)))
    expect(await w.run()).toEqual({ state: 'off', reason: 'switch_off' })
    expect(await rows()).toEqual([])
    expect(await settingsCount()).toBe(0)
    expect(w.kit.calls).toEqual([])
  })

  it('does nothing without a Kit key, even with the switch on', async () => {
    const w = setup({ key: null })
    await w.on()
    w.later(MIN)
    w.posts.push(post('new', w.at()))
    expect(await w.run()).toEqual({ state: 'off', reason: 'no_key' })
    expect(await rows()).toEqual([])
  })

  it('never sends a post that was live before the first run, nor one published while it was off', async () => {
    const w = setup()
    w.posts.push(post('old', new Date(T0.getTime() - 30 * DAY)), post('today', new Date(T0.getTime() - 5 * MIN)))
    await w.on()
    // The first run with it on writes the start time: nothing before it qualifies.
    expect(await w.run()).toMatchObject({ state: 'idle', since: T0.toISOString() })
    w.later(15 * MIN)
    expect(await w.run()).toMatchObject({ state: 'idle' })

    // Off, a post, on again: the one published while off is never sent either.
    await w.off()
    w.later(HOUR)
    w.posts.push(post('while-off', w.at()))
    w.later(HOUR)
    await w.on()
    w.later(15 * MIN)
    expect(await w.run()).toMatchObject({ state: 'idle' })
    expect(w.kit.broadcasts()).toEqual([])
    // All three are settled, so none of them can look new later; the admin's list leaves them out.
    expect((await rows()).map((r) => [r.post_id, r.status, r.error])).toEqual([
      ['old', 'skipped', 'existing'],
      ['today', 'skipped', 'existing'],
      ['while-off', 'skipped', 'existing'],
    ])
    expect(await w.service().recent()).toEqual([])
  })

  it('uses the start time even when the switch was turned on before this feature existed', async () => {
    const w = setup()
    await w.on() // long ago, before the feature: no start time yet
    w.later(2 * DAY)
    w.posts.push(post('before-feature', new Date(w.at().getTime() - HOUR)))
    expect(await w.run()).toMatchObject({ state: 'idle', since: w.at().toISOString() })
    expect(w.kit.broadcasts()).toEqual([])
  })

  it('never sends a post dated in the future until its date, nor a draft, even if the source returns them', async () => {
    const w = setup()
    await w.on()
    await w.run()
    w.later(15 * MIN)
    w.posts.push(post('future', new Date(w.at().getTime() + DAY)), post('drafts.x', w.at()), { _id: 'bad' } as NewsletterPost)
    expect(await w.run()).toMatchObject({ state: 'idle' })
    expect(w.kit.calls.filter((c) => c.method === 'POST')).toEqual([])
    expect(await rows()).toEqual([])
  })

  it('schedules a new post once, to the posts and everything tags, and never again', async () => {
    const w = setup()
    await w.on()
    await w.run()
    w.later(20 * MIN)
    const published = new Date(w.at().getTime() - 5 * MIN)
    w.posts.push(post('p1', published))

    const report = await w.run()
    // Found Tuesday at 04:20 PST: 7:00 PST that morning.
    const sendAt = '2026-12-01T15:00:00.000Z'
    expect(report).toMatchObject({ state: 'scheduled', postId: 'p1', slug: 'post-p1', sendAt })
    const [broadcast] = w.kit.broadcasts()
    expect(w.kit.broadcasts()).toHaveLength(1)
    const tagIds = w.kit.tags().filter((t) => POST_TAGS.includes(t.name)).map((t) => Number(t.id))
    expect(broadcast).toMatchObject({
      subject: 'Post p1',
      send_at: sendAt,
      public: false,
      published_at: published.toISOString(),
      description: "N8's Notions post: post-p1 (p1)",
      subscriber_filter: [{ any: [{ type: 'tag', ids: tagIds }] }],
    })
    expect(tagIds).toHaveLength(2)
    expect(await rows()).toEqual([
      expect.objectContaining({ post_id: 'p1', status: 'scheduled', broadcast_id: broadcast.id, send_at: sendAt, error: null }),
    ])

    // The next runs, an edit (new title, new date) and a republish: nothing more.
    w.later(15 * MIN)
    expect(await w.run()).toMatchObject({ state: 'idle' })
    w.posts[0] = { ...w.posts[0], title: 'Post p1, fixed', publishedAt: w.at().toISOString() }
    w.later(15 * MIN)
    expect(await w.run()).toMatchObject({ state: 'idle' })
    expect(w.kit.broadcasts()).toHaveLength(1)

    // Logged without any address.
    const lines = [...logged.notice.mock.calls, ...logged.error.mock.calls].flat().join(' ')
    expect(lines).toContain('claimed')
    expect(lines).toContain('scheduled')
    expect(lines).not.toContain('@')
  })

  it('sends one post per run, oldest first', async () => {
    const w = setup()
    await w.on()
    await w.run()
    w.later(20 * MIN)
    w.posts.push(post('second', new Date(w.at().getTime() - 2 * MIN)), post('first', new Date(w.at().getTime() - 4 * MIN)))
    expect(await w.run()).toMatchObject({ state: 'scheduled', postId: 'first' })
    w.later(15 * MIN)
    expect(await w.run()).toMatchObject({ state: 'scheduled', postId: 'second' })
    expect(w.kit.broadcasts().map((b) => b.subject)).toEqual(['Post first', 'Post second'])
  })

  it(`sends at most ${DAILY_CAP} in any 24 hours, then the rest in turn`, async () => {
    const w = setup()
    await w.on()
    await w.run()
    w.later(20 * MIN)
    for (const id of ['a', 'b', 'c']) w.posts.push(post(id, new Date(w.at().getTime() - MIN)))
    expect(await w.run()).toMatchObject({ state: 'scheduled' })
    w.later(15 * MIN)
    expect(await w.run()).toMatchObject({ state: 'scheduled' })
    w.later(15 * MIN)
    expect(await w.run()).toMatchObject({ state: 'capped' })
    w.later(12 * HOUR)
    expect(await w.run()).toMatchObject({ state: 'capped' })
    expect(w.kit.broadcasts()).toHaveLength(2)

    // A day after the first claim (Wednesday 05:05 PST): the third goes, at 7:00 PST that morning.
    w.later(12 * HOUR)
    const report = await w.run()
    expect(report).toMatchObject({ state: 'scheduled', postId: 'c', sendAt: '2026-12-02T15:00:00.000Z' })
    expect(w.kit.broadcasts()).toHaveLength(3)
  })

  it('holds weekend posts for Monday 7:00, two at most, the third on Tuesday; the age cutoff does not bite', async () => {
    const w = setup({ start: new Date('2026-12-04T12:00:00.000Z') }) // Friday 04:00 PST
    await w.on()
    await w.run()

    // Friday 06:01 PST: just misses Friday 7:00, so Monday 07:00 PST, almost 73 hours on.
    w.posts.push(post('fri', new Date('2026-12-04T14:01:00.000Z')))
    w.later(2 * HOUR + 15 * MIN)
    const fri = await w.run()
    expect(fri).toMatchObject({ state: 'scheduled', postId: 'fri', sendAt: '2026-12-07T15:00:00.000Z' })
    // The cutoff is measured when the post is claimed (15 minutes after publishing), not at the send time.
    expect(Date.parse('2026-12-07T15:00:00.000Z') - Date.parse('2026-12-04T14:01:00.000Z')).toBeGreaterThan(MAX_POST_AGE_MS)

    // Saturday 10:00 PST: Monday too.
    w.posts.push(post('sat', new Date('2026-12-05T18:00:00.000Z')))
    w.later(28 * HOUR)
    expect(await w.run()).toMatchObject({ state: 'scheduled', postId: 'sat', sendAt: '2026-12-07T15:00:00.000Z' })

    // Sunday 16:00 PST: Monday is full, so Tuesday 07:00 PST.
    w.posts.push(post('sun', new Date('2026-12-07T00:00:00.000Z')))
    w.later(30 * HOUR) // Sunday 16:15 PST
    expect(w.at().toISOString()).toBe('2026-12-07T00:15:00.000Z')
    expect(await w.run()).toMatchObject({ state: 'scheduled', postId: 'sun', sendAt: '2026-12-08T15:00:00.000Z' })

    expect(w.kit.broadcasts().map((b) => [b.subject, b.send_at])).toEqual([
      ['Post fri', '2026-12-07T15:00:00.000Z'],
      ['Post sat', '2026-12-07T15:00:00.000Z'],
      ['Post sun', '2026-12-08T15:00:00.000Z'],
    ])
  })

  it('counts a failed attempt toward the cap', async () => {
    const w = setup()
    await w.on()
    await w.run()
    w.later(20 * MIN)
    for (const id of ['a', 'b', 'c']) w.posts.push(post(id, new Date(w.at().getTime() - MIN)))
    w.failBroadcasts(() => json(403, { errors: ['You do not have sufficient permissions to access this resource. Please contact support.'] }))
    expect(await w.run()).toMatchObject({ state: 'failed', postId: 'a' })
    w.heal()
    w.later(15 * MIN)
    expect(await w.run()).toMatchObject({ state: 'scheduled', postId: 'b' })
    w.later(15 * MIN)
    expect(await w.run()).toMatchObject({ state: 'capped' })
  })

  it.each([
    ['a 403 (plan without permission)', () => json(403, { errors: ['You do not have sufficient permissions to access this resource. Please contact support.'] }), /403: You do not have sufficient permissions/],
    ['a 422', () => json(422, { errors: ['Email template not found'] }), /422: Email template not found/],
    ['a timeout', () => Object.assign(new Error('The operation was aborted due to timeout'), { name: 'TimeoutError' }), /unreachable: TimeoutError/],
  ])('leaves a post failed and visible after %s, and never tries it again', async (_, failure, message) => {
    const w = setup()
    await w.on()
    await w.run()
    w.later(20 * MIN)
    w.posts.push(post('p1', new Date(w.at().getTime() - MIN)))
    w.failBroadcasts(failure)

    const report = await w.run()
    expect(report).toMatchObject({ state: 'failed', postId: 'p1' })
    expect((report as { error: string }).error).toMatch(message)
    const [row] = await rows()
    expect(row).toMatchObject({ post_id: 'p1', status: 'failed', broadcast_id: null })
    expect(row.error).toMatch(message)
    expect(logged.error).toHaveBeenCalled()

    // Kit healthy again: the failed post stays failed, no loop.
    w.heal()
    for (let i = 0; i < 4; i++) {
      w.later(15 * MIN)
      expect(await w.run()).toMatchObject({ state: 'idle' })
    }
    expect(w.kit.broadcasts()).toEqual([])
    expect(w.kit.calls.filter((c) => c.method === 'POST' && c.path === '/broadcasts')).toEqual([])
  })

  it('never retries a post left claimed by a run that stopped before recording Kit’s answer', async () => {
    const w = setup()
    await w.on()
    await w.run()
    w.later(20 * MIN)
    const p = post('p1', new Date(w.at().getTime() - MIN))
    w.posts.push(p)
    // What a crash between the claim and the update leaves behind.
    await dbs.waitlist
      .prepare("INSERT INTO newsletter_post_emails (post_id, slug, title, published_at, status, claimed_at, send_at) VALUES (?, ?, ?, ?, 'claimed', ?, ?)")
      .bind(p._id, p.slug, p.title, p.publishedAt, w.at().toISOString(), w.at().toISOString())
      .run()
    w.later(15 * MIN)
    expect(await w.run()).toMatchObject({ state: 'idle', stuck: [] })
    // Reported as stuck once, after half an hour, and only once.
    w.later(30 * MIN)
    expect(await w.run()).toMatchObject({ state: 'idle', stuck: ['post-p1'] })
    w.later(2 * DAY)
    expect(await w.run()).toMatchObject({ state: 'idle', stuck: [] })
    expect(w.kit.broadcasts()).toEqual([])
    expect(await rows()).toEqual([expect.objectContaining({ post_id: 'p1', status: 'claimed', broadcast_id: null })])
    expect(await w.service().recent()).toEqual([expect.objectContaining({ post_id: 'p1', status: 'claimed' })])
  })

  it('skips, once and for good, a post that waited past MAX_POST_AGE_MS', async () => {
    const w = setup()
    await w.on()
    await w.run()
    w.later(20 * MIN)
    w.posts.push(post('stale', new Date(w.at().getTime() - MIN)))
    // The cron did not run for days (an outage).
    w.later(MAX_POST_AGE_MS + HOUR)
    expect(await w.run()).toMatchObject({ state: 'idle', skipped: [{ postId: 'stale', slug: 'post-stale', reason: 'too_old' }] })
    expect(await rows()).toEqual([expect.objectContaining({ post_id: 'stale', status: 'skipped', error: 'too_old', send_at: null })])
    w.later(15 * MIN)
    expect(await w.run()).toMatchObject({ state: 'idle', skipped: [] })
    expect(w.kit.broadcasts()).toEqual([])
  })

  it('skips a post when no one could want it (neither tag exists in Kit yet), and never creates the tags', async () => {
    const w = setup({ tags: [] })
    await w.on()
    await w.run()
    w.later(20 * MIN)
    w.posts.push(post('p1', new Date(w.at().getTime() - MIN)))
    expect(await w.run()).toMatchObject({ state: 'idle', skipped: [{ postId: 'p1', slug: 'post-p1', reason: 'no_audience' }] })
    expect(await rows()).toEqual([expect.objectContaining({ post_id: 'p1', status: 'skipped', error: 'no_audience' })])
    expect(w.kit.tags()).toEqual([])
    expect(w.kit.calls.filter((c) => c.method === 'POST')).toEqual([])

    // A sign-up creates the tags later: that post still never goes, the next one does.
    for (const name of POST_TAGS) w.kit.addTag(name)
    w.later(15 * MIN)
    w.posts.push(post('p2', w.at()))
    w.later(15 * MIN)
    expect(await w.run()).toMatchObject({ state: 'scheduled', postId: 'p2' })
    expect(w.kit.broadcasts()).toHaveLength(1)
  })

  it('sends to the one tag that exists when the other does not', async () => {
    const w = setup({ tags: ['n8 Notions posts', 'New launches'] })
    await w.on()
    await w.run()
    w.later(20 * MIN)
    w.posts.push(post('p1', new Date(w.at().getTime() - MIN)))
    expect(await w.run()).toMatchObject({ state: 'scheduled' })
    const notions = w.kit.tags().find((t) => t.name === 'n8 Notions posts')!
    expect(w.kit.broadcasts()[0].subscriber_filter).toEqual([{ any: [{ type: 'tag', ids: [Number(notions.id)] }] }])
  })

  it('claims nothing when the posts or the tags cannot be read', async () => {
    const w = setup()
    await w.on()
    await w.run()
    w.later(20 * MIN)
    const failing = new PostEmails({
      db: dbs.waitlist,
      kit: kitClient({ apiKey: 'k', base: 'https://kit.test/v4', fetch: w.kit.fetch }),
      posts: async () => {
        throw new Error('sanity query 500')
      },
      now: w.at,
    })
    expect(await failing.run()).toMatchObject({ state: 'error', error: 'sanity query 500' })

    w.posts.push(post('p1', new Date(w.at().getTime() - MIN)))
    const tagsDown = new PostEmails({
      db: dbs.waitlist,
      kit: kitClient({ apiKey: 'k', base: 'https://kit.test/v4', fetch: async () => json(503, { errors: ['down'] }) }),
      posts: async () => w.posts,
      now: w.at,
    })
    expect(await tagsDown.run()).toMatchObject({ state: 'error' })
    expect(await rows()).toEqual([])
    // Back up: it goes.
    expect(await w.run()).toMatchObject({ state: 'scheduled', postId: 'p1' })
  })

  it('lets only one of two runs at once claim a post', async () => {
    const w = setup()
    await w.on()
    await w.run()
    w.later(20 * MIN)
    w.posts.push(post('p1', new Date(w.at().getTime() - MIN)))
    const reports = await Promise.all([w.run(), w.run()])
    expect(reports.filter((r) => r.state === 'scheduled')).toHaveLength(1)
    expect(w.kit.broadcasts()).toHaveLength(1)
  })
})

/**
 * The change that reads a post's age from when it went live, on the site as it
 * is: a newsletter that has been running for weeks (posts_since, some posts
 * with a row and some without), and no baseline yet. Nothing that exists at
 * that first run may ever be emailed, whatever is done to it later.
 */
describe('PostEmails.run on a site that already has posts', { timeout: 30_000 }, () => {
  const SINCE = '2026-12-03T17:30:00.000Z'
  const DEPLOY = new Date('2026-12-22T18:07:00.000Z') // a Tuesday

  /** As live now: seven posts, all older than three days, two with a row from before. */
  const LIVE = [
    post('sample-1', new Date('2026-06-01T12:00:00Z'), { createdAt: '2026-11-01T00:00:00Z' }),
    post('sample-2', new Date('2026-06-08T12:00:00Z'), { createdAt: '2026-11-01T00:00:00Z' }),
    post('sample-3', new Date('2026-06-15T12:00:00Z'), { createdAt: null }),
    post('sample-4', new Date('2026-06-22T12:00:00Z')),
    post('artifacts', new Date('2026-11-30T17:00:00Z'), { createdAt: '2026-11-29T00:00:00Z' }),
    post('native', new Date('2026-12-01T17:00:00Z'), { createdAt: '2026-12-01T00:00:00Z' }),
    post('prompting', new Date('2026-12-03T17:00:00Z'), { createdAt: '2026-12-03T21:20:20Z' }),
  ]

  async function live(posts: NewsletterPost[] = LIVE, start = DEPLOY) {
    const w = setup({ start })
    await dbs.waitlist.batch([
      dbs.waitlist.prepare("INSERT INTO newsletter_settings (k, v, updated_at, updated_by) VALUES ('switch', '1', ?, 'owner')").bind('2026-12-03T17:00:00.000Z'),
      dbs.waitlist.prepare("INSERT INTO newsletter_settings (k, v, updated_at, updated_by) VALUES ('posts_since', ?, ?, 'cron')").bind(SINCE, SINCE),
    ])
    w.posts.push(...posts.map((p) => ({ ...p })))
    return w
  }
  const known = (p: NewsletterPost, status: string, error: string | null) =>
    dbs.waitlist
      .prepare('INSERT INTO newsletter_post_emails (post_id, slug, title, published_at, status, claimed_at, error) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .bind(p._id, p.slug, p.title, p.publishedAt, status, '2026-12-04T00:00:00.000Z', error)
      .run()
  /** Runs the cron for a while, every 15 minutes as live unless a longer step will do. */
  const runFor = async (w: Awaited<ReturnType<typeof live>>, ms: number, step = 15 * MIN) => {
    const reports = []
    for (const end = w.at().getTime() + ms; w.at().getTime() < end; ) {
      w.later(step)
      reports.push(await w.run())
    }
    return reports
  }
  const edit = (w: { posts: NewsletterPost[] }, id: string, change: Partial<NewsletterPost>) => {
    const i = w.posts.findIndex((p) => p._id === id)
    w.posts[i] = { ...w.posts[i], ...change }
  }

  it('the first run after the deploy emails nothing and settles every post, with or without a row', async () => {
    const w = await live()
    await known(LIVE[5], 'scheduled', null)
    await known(LIVE[6], 'skipped', 'too_old')
    expect(await w.run()).toEqual({ state: 'idle', since: SINCE, skipped: [], stuck: [] })
    const all = await rows()
    expect(all).toHaveLength(7)
    // The rows from before are as they were.
    expect(all.find((r) => r.post_id === 'native')).toMatchObject({ status: 'scheduled', error: null })
    expect(all.find((r) => r.post_id === 'prompting')).toMatchObject({ status: 'skipped', error: 'too_old' })
    expect(all.filter((r) => r.error === 'existing')).toHaveLength(5)
    await runFor(w, 2 * HOUR)
    expect(w.kit.calls).toEqual([])
  })

  it.each([
    ['edited', { title: 'A new title' }],
    ['given a date of today', { publishedAt: new Date(DEPLOY.getTime() + HOUR).toISOString() }],
    ['given a new address and a date of today', { slug: 'moved', publishedAt: new Date(DEPLOY.getTime() + HOUR).toISOString() }],
    ['given a new creation time and a date of today', { createdAt: new Date(DEPLOY.getTime() + HOUR).toISOString(), publishedAt: new Date(DEPLOY.getTime() + HOUR).toISOString() }],
  ])('never emails a post from before that is later %s, nor after it is unpublished and published again', async (_, change) => {
    const w = await live()
    await known(LIVE[6], 'skipped', 'too_old')
    await w.run()
    w.later(2 * HOUR)
    for (const p of LIVE) edit(w, p._id, change)
    await runFor(w, HOUR)
    const away = w.posts.splice(0)
    await runFor(w, HOUR)
    w.posts.push(...away)
    await runFor(w, HOUR)
    expect(w.kit.calls).toEqual([])
  })

  it('never emails a post that was unpublished during the first run and comes back with its old date', async () => {
    // Created before the per-post emails, since then, and at a time Sanity did not give.
    const hidden = [
      LIVE[0],
      LIVE[3],
      post('december', new Date('2026-12-10T12:00:00Z'), { createdAt: '2026-12-09T00:00:00Z' }),
      post('late-created', new Date('2026-12-10T12:00:00Z'), { createdAt: new Date(DEPLOY.getTime() + HOUR).toISOString() }),
    ]
    const w = await live(LIVE.filter((p) => !hidden.includes(p)))
    await w.run()
    w.later(2 * HOUR)
    w.posts.push(...hidden)
    const [report] = await runFor(w, 15 * MIN)
    // Told to the owner instead, each once.
    expect((report as { skipped: unknown }).skipped).toEqual([
      { postId: 'sample-1', slug: 'post-sample-1', reason: 'before_start' },
      { postId: 'sample-4', slug: 'post-sample-4', reason: 'before_start' },
      { postId: 'december', slug: 'post-december', reason: 'too_old' },
      { postId: 'late-created', slug: 'post-late-created', reason: 'too_old' },
    ])
    expect(await w.run()).toMatchObject({ skipped: [] })
    expect(w.kit.calls).toEqual([])
  })

  it('never emails a post from before the per-post emails, even hidden during the first run and dated today', async () => {
    const w = await live(LIVE.slice(1))
    await w.run()
    w.later(2 * HOUR)
    w.posts.push({ ...LIVE[0], publishedAt: w.at().toISOString() })
    w.later(15 * MIN)
    expect(await w.run()).toMatchObject({ state: 'idle', skipped: [{ postId: 'sample-1', reason: 'before_start' }] })
    expect(w.kit.calls).toEqual([])
  })

  it('emails nothing old when Sanity answered the first run with no posts at all', async () => {
    const w = await live([])
    expect(await w.run()).toMatchObject({ state: 'idle' })
    w.posts.push(...LIVE)
    await runFor(w, HOUR)
    expect(w.kit.calls).toEqual([])
    expect((await rows()).every((r) => r.status === 'skipped')).toBe(true)
  })

  it('takes no baseline while Sanity is down', async () => {
    const w = await live()
    const failing = new PostEmails({
      db: dbs.waitlist,
      kit: kitClient({ apiKey: 'k', base: 'https://kit.test/v4', fetch: w.kit.fetch }),
      posts: async () => {
        throw new Error('sanity query 500')
      },
      now: w.at,
    })
    expect(await failing.run()).toMatchObject({ state: 'error' })
    expect(await rows()).toEqual([])
    await w.run()
    expect(await rows()).toHaveLength(7)
  })

  it('tells the owner of a post from the last three days that the first run settled', async () => {
    const recent = post('recent', new Date(DEPLOY.getTime() - HOUR), { createdAt: new Date(DEPLOY.getTime() - DAY).toISOString() })
    const w = await live([...LIVE, recent])
    expect(await w.run()).toMatchObject({ state: 'idle', skipped: [{ postId: 'recent', slug: 'post-recent', reason: 'existing' }] })
    await runFor(w, HOUR)
    expect(w.kit.calls).toEqual([])
  })

  it('emails a new post whose typed date is days old, once, with the usual time to cancel', async () => {
    const w = await live()
    await w.run()
    await runFor(w, 10 * DAY, 2 * DAY)
    // Started five days ago, dated then, published just now.
    const started = new Date(w.at().getTime() - 5 * DAY)
    w.posts.push(post('slow', started, { createdAt: started.toISOString() }))
    w.later(15 * MIN)
    const report = await w.run()
    expect(report).toMatchObject({ state: 'scheduled', postId: 'slow' })
    expect(Date.parse((report as { sendAt: string }).sendAt) - w.at().getTime()).toBeGreaterThanOrEqual(MIN_GAP_MS)
    edit(w, 'slow', { publishedAt: w.at().toISOString() })
    await runFor(w, HOUR)
    expect(w.kit.broadcasts()).toHaveLength(1)
  })

  it('skips a post dated before the first run, and says so, since it could be an old one', async () => {
    const w = await live()
    await w.run()
    w.later(DAY)
    w.posts.push(post('backdated', new Date(DEPLOY.getTime() - 5 * DAY), { createdAt: new Date(DEPLOY.getTime() + HOUR).toISOString() }))
    expect(await w.run()).toMatchObject({ state: 'idle', skipped: [{ postId: 'backdated', reason: 'too_old' }] })
    expect(w.kit.calls).toEqual([])
  })

  it('after an outage of more than three days, skips the late posts instead of sending stale ones', async () => {
    const w = await live()
    await w.run()
    await runFor(w, 10 * DAY, 2 * DAY)
    const dated = new Date(w.at().getTime() - 4 * DAY)
    w.posts.push(post('stale', dated, { createdAt: dated.toISOString() }))
    w.later(MAX_POST_AGE_MS + HOUR)
    expect(await w.run()).toMatchObject({ state: 'idle', skipped: [{ postId: 'stale', reason: 'too_old' }] })
  })

  it('a bulk publish of backdated posts goes out two a day and stops after three days', async () => {
    const w = await live()
    await w.run()
    await runFor(w, 10 * DAY, 2 * DAY)
    const dated = new Date(w.at().getTime() - 5 * DAY)
    for (let i = 0; i < 12; i++) w.posts.push(post(`bulk-${i}`, new Date(dated.getTime() + i), { createdAt: dated.toISOString() }))
    const reports = await runFor(w, 5 * DAY, 6 * HOUR)
    // Three days of at most two a day, and the one that starts the fourth.
    expect(w.kit.broadcasts().length).toBeGreaterThanOrEqual(3 * DAILY_CAP - 1)
    expect(w.kit.broadcasts().length).toBeLessThanOrEqual(4 * DAILY_CAP)
    const skipped = reports.flatMap((r) => (r.state === 'off' ? [] : r.skipped))
    expect(skipped.length + w.kit.broadcasts().length).toBe(12)
  })

  it('emails a post dated in the future at its date, and never one that was already there at the first run', async () => {
    const soon = (w: { at: () => Date }) => new Date(w.at().getTime() + 5 * HOUR)
    const w = await live()
    const waiting = post('waiting', soon(w), { createdAt: '2026-12-20T00:00:00Z' })
    w.posts.push(waiting)
    expect(await w.run()).toMatchObject({ state: 'idle', skipped: [{ postId: 'waiting', reason: 'existing' }] })
    const next = post('next', soon(w), { createdAt: w.at().toISOString() })
    w.posts.push(next)
    const early = await runFor(w, 4 * HOUR)
    expect(early.every((r) => r.state === 'idle')).toBe(true)
    await runFor(w, 2 * HOUR)
    expect(w.kit.broadcasts().map((b) => b.subject)).toEqual(['Post next'])
  })

  it('treats a copy under the address of an earlier post as that post again', async () => {
    const w = await live()
    await w.run()
    w.later(DAY)
    w.posts.splice(w.posts.findIndex((p) => p._id === 'native'), 1)
    w.posts.push(post('copy', w.at(), { slug: 'post-native', createdAt: w.at().toISOString() }))
    w.later(15 * MIN)
    expect(await w.run()).toMatchObject({ state: 'idle', skipped: [{ postId: 'copy', reason: 'same_address' }] })
    expect(w.kit.calls).toEqual([])
  })

  it('takes a new baseline when the newsletter is turned back on', async () => {
    const w = await live()
    await w.run()
    w.later(DAY)
    await w.off()
    w.later(HOUR)
    const created = w.at().toISOString()
    w.posts.push(post('while-off', w.at(), { createdAt: created }))
    w.later(HOUR)
    await w.on()
    w.later(15 * MIN)
    await runFor(w, HOUR)
    edit(w, 'while-off', { publishedAt: w.at().toISOString() })
    await runFor(w, HOUR)
    expect(w.kit.calls).toEqual([])
  })
})

describe('kitClient.createBroadcast', () => {
  const client = (kit: FakeKit) => kitClient({ apiKey: 'k', base: 'https://kit.test/v4', fetch: kit.fetch })!
  const input = { subject: 's', content: '<p>c</p>', description: 'd', previewText: 'p', public: false, publishedAt: T0.toISOString(), sendAt: T0.toISOString() }

  it('refuses an empty audience (Kit would send to everyone)', async () => {
    const kit = fakeKit()
    await expect(client(kit).createBroadcast({ ...input, tagIds: [] })).rejects.toThrow('needs tag ids')
    await expect(client(kit).createBroadcast({ ...input, tagIds: ['x'] })).rejects.toThrow('needs tag ids')
    expect(kit.calls).toEqual([])
  })

  it('refuses a missing send time (Kit would keep a draft, or send at once)', async () => {
    const kit = fakeKit()
    await expect(client(kit).createBroadcast({ ...input, sendAt: '', tagIds: ['1'] })).rejects.toThrow('send time')
    expect(kit.calls).toEqual([])
  })
})

describe('sanityPosts', () => {
  it('asks the published perspective for every post, with its creation time and no limit, and returns them', async () => {
    let asked = ''
    const source = sanityPosts(async (url) => {
      asked = String(url)
      return json(200, { result: [post('p1', T0)] })
    })
    expect(await source()).toEqual([post('p1', T0)])
    const url = new URL(asked)
    expect(url.host).toBe('abgyc32w.api.sanity.io')
    expect(url.pathname).toBe('/v2024-07-01/data/query/production')
    expect(url.searchParams.get('perspective')).toBe('published')
    const query = url.searchParams.get('query')!
    expect(query).toMatch(/^\*\[_type == "post"\] \| order\(_createdAt asc\)\{/)
    expect(query).toContain('"createdAt": _createdAt')
    // A limit would leave posts out of the baseline, to look new later.
    expect(query).not.toMatch(/\[0\.\.\.?\d+\]/)
  })

  it('throws on an error or an unexpected answer', async () => {
    await expect(sanityPosts(async () => json(500, {}))()).rejects.toThrow('sanity query 500')
    await expect(sanityPosts(async () => json(200, {}))()).rejects.toThrow('no result')
  })
})

describe('sanityRecentPosts', () => {
  it('reads the newest published posts with the fields the email uses, and drops drafts', async () => {
    let asked = ''
    const posts = await sanityRecentPosts(async (url) => {
      asked = String(url)
      return json(200, { result: [post('p1', T0), { ...post('p2', T0), _id: 'drafts.p2' }, { title: 'no id' }] })
    })
    expect(posts).toEqual([post('p1', T0)])
    const url = new URL(asked)
    expect(url.searchParams.get('perspective')).toBe('published')
    const query = url.searchParams.get('query')!
    expect(query).toContain('order(publishedAt desc)')
    expect(query).toContain('"excerpt": coalesce(excerpt, seo.metaDescription)')
  })
})
