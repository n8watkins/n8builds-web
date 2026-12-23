import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import BuildLogPage from '@/app/builds/page'
import BuildLogView from '@/components/log/BuildLogView'
import { getBuildLog, getBuildLogSample } from '@/lib/build-log'
import { monthWindows } from '@/lib/contributions'

// What /builds hands to the browser, with GitHub answered here: private work reaches it as counts per day
// and nothing else, and it never falls back to the recorded copy the preview has.

const SECRET = {
  isPrivate: true,
  name: 'secret-client-app',
  nameWithOwner: 'n8watkins/secret-client-app',
  description: 'Confidential rebuild',
  url: 'https://github.com/n8watkins/secret-client-app',
}
const row = (repository: object, commitCount: number) => ({
  repository,
  contributions: { nodes: [{ occurredAt: '2026-12-13T08:00:00Z', commitCount, message: 'Confidential rebuild, part 2' }] },
})

/** December's answer: 122 contributions on the 13th, 40 of them public, the rest in a private repo GitHub names. */
function contributions(month: string) {
  const answer: Record<string, unknown> = {
    calendar: { contributionCalendar: { weeks: month === '2026-12' ? [{ contributionDays: [{ date: '2026-12-13', contributionCount: 122 }] }] : [] } },
  }
  monthWindows(month).forEach((w, i) => {
    const holds = w.from <= '2026-12-13' && w.to >= '2026-12-13'
    answer[`w${i}`] = {
      commitContributionsByRepository: holds ? [row(SECRET, 82), row({ isPrivate: false }, 40)] : [],
      issueContributionsByRepository: [],
      pullRequestContributionsByRepository: [],
      pullRequestReviewContributionsByRepository: [],
      repositoryContributions: { nodes: [] },
    }
  })
  return answer
}

const github = async (url: string, init?: RequestInit) => {
  if (url.endsWith('/graphql')) {
    const month = /w1: contributionsCollection\(from: "(\d{4}-\d{2})/.exec(JSON.parse(String(init?.body)).query)![1]
    return Response.json({ data: { user: contributions(month) } })
  }
  if (url.endsWith('/repos/n8watkins/solara')) return Response.json({ pushed_at: '2026-12-13T08:00:00Z' })
  if (url.includes('/solara/releases')) return Response.json([])
  if (url.includes('/solara/commits'))
    return Response.json([
      { sha: 'abc', html_url: 'https://github.com/n8watkins/solara/commit/abc', author: { login: 'n8watkins' }, parents: [{}], commit: { message: 'feat: pause a timer', author: { date: '2026-12-13T08:00:00Z' } } },
    ])
  return new Response('nope', { status: 500 })
}

/** Everything the page's elements are given, the props of its browser parts included. */
const props = (tree: unknown) => JSON.stringify(tree, (key, value) => (key === '_owner' || key === '_store' ? undefined : value))

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-21T20:00:00Z'), toFake: ['Date'] })
  vi.stubEnv('BUILD_LOG_FIXTURE', '')
  vi.stubEnv('GITHUB_TOKEN', 'test-token')
  vi.stubEnv('NEXT_PUBLIC_SANITY_PROJECT_ID', '')
  vi.spyOn(console, 'warn').mockImplementation(() => {})
})
afterEach(() => vi.useRealTimers())

describe('/builds', () => {
  it('lets private work out as numbers per day, never a name or a description', async () => {
    vi.stubGlobal('fetch', vi.fn(github))
    const page = props(await BuildLogPage()) + props(await BuildLogView({ log: await getBuildLog() }))
    // The private day is there, as a number...
    expect(page).toContain('"private":{"2026-12-13":82}')
    expect(page).toContain('"public":{"2026-12-13":40}')
    expect(page).toContain('Pause a timer')
    // ...and nothing else about it.
    expect(page).not.toMatch(/secret|confidential|isPrivate/i)
  })

  it('throws when GitHub can not be read, so the last good page stays, and never shows the recorded copy', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('rate limited', { status: 403 })))
    await expect(BuildLogPage()).rejects.toThrow(/GitHub returned nothing/)
  })

  it('labels the recorded copy where the preview shows it, and leaves its made-up private counts out', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('rate limited', { status: 403 })))
    const preview = props(await BuildLogView({ log: await getBuildLogSample(), sample: true }))
    expect(preview).toContain('Sample data')
    expect(preview).toContain('"private":{}')
  })

  it('says once, plainly, where the history is incomplete', async () => {
    vi.stubGlobal('fetch', vi.fn(github))
    const log = await getBuildLog()
    expect(props(await BuildLogView({ log }))).not.toContain('History incomplete')
    expect(props(await BuildLogView({ log: { ...log, incompleteBefore: '2026-03-14' } }))).toContain('"History incomplete before ","March 2026"')
  })
})
