import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import CommitSplitCard from '@/components/log/CommitSplitCard'
import { dayKey, getAllCommits } from '@/lib/build-log'
import {
  contributionsQuery,
  followedActivity,
  monthsFrom,
  splitActivity,
  splitBlocks,
  splitCount,
  splitStats,
  statFigures,
  type CommitActivity,
  type ContributionWindow,
} from '@/lib/commit-heatmap'

// Every commit, public and private apart (round 4 of the build log). The hard rule: only numbers per day may
// leave lib/commit-heatmap.ts, never anything that names a private repo or says how many there are.

const node = (day: string, commitCount: number) => ({ occurredAt: `${day}T08:00:00Z`, commitCount })
const row = (isPrivate: boolean, ...nodes: ReturnType<typeof node>[]) => ({ repository: { isPrivate }, contributions: { nodes } })
const win = (rows: ContributionWindow['commitContributionsByRepository'], restricted = 0, total = 0): ContributionWindow => ({
  totalCommitContributions: total,
  restrictedContributionsCount: restricted,
  commitContributionsByRepository: rows,
})
const range = { from: '2026-12-01', to: '2026-12-21', dayOf: dayKey }
const december = (window: ContributionWindow | null) => splitActivity([{ month: '2026-12', window }], range)

describe('splitActivity', () => {
  it('adds up public and private commits per Los Angeles day, inside the window only', () => {
    const a = december(
      win([
        row(false, node('2026-12-13', 30), node('2026-12-14', 2)),
        row(false, node('2026-12-13', 10)),
        row(true, node('2026-12-13', 82), node('2026-11-30', 9), node('2026-12-22', 9)),
      ]),
    )
    expect(a).toEqual({ public: { '2026-12-13': 40, '2026-12-14': 2 }, private: { '2026-12-13': 82 }, from: '2026-12-01', to: '2026-12-21', scope: 'all' })
    expect(splitCount({ public: 40, private: 82 }, true)).toBe('40 public, 82 private')
  })

  it('counts the days two windows share once', () => {
    const shared = win([row(false, node('2026-11-30', 5), node('2026-12-01', 7))])
    const a = splitActivity(
      [
        { month: '2026-11', window: shared },
        { month: '2026-12', window: shared },
      ],
      { ...range, from: '2026-11-01' },
    )
    expect(a.public).toEqual({ '2026-11-30': 5, '2026-12-01': 7 })
  })

  it('reads a plain UTC midnight as the day it names', () => {
    const a = december(win([row(false, { occurredAt: '2026-12-05T00:00:00Z', commitCount: 3 })]))
    expect(a.public).toEqual({ '2026-12-05': 3 })
  })

  it('says what the token could see', () => {
    const pub = row(false, node('2026-12-02', 1))
    const priv = row(true, node('2026-12-02', 1))
    expect(december(win([pub, priv])).scope).toBe('all')
    expect(december(win([pub, priv], 12)).scope).toBe('partial')
    expect(december(win([pub], 12)).scope).toBe('public')
    expect(december(win([pub])).scope).toBe('public')
  })

  it('counts a repo that does not say it is public as private, and marks missing rows as low', () => {
    const a = december(win([{ repository: null, contributions: { nodes: [node('2026-12-02', 4), null] } }, null], 0, 9))
    expect(a.public).toEqual({})
    expect(a.private).toEqual({ '2026-12-02': 4 })
    expect(a.low).toBe(true)
    expect(december(null).low).toBe(true)
  })
})

describe('privacy', () => {
  // What GitHub would send if the query ever asked for more, or its answer carried more.
  const secret = {
    repository: { isPrivate: true, name: 'secret-client-app', nameWithOwner: 'n8watkins/secret-client-app', description: 'Confidential rebuild', url: 'https://github.com/n8watkins/secret-client-app' },
    contributions: { totalCount: 777, nodes: [{ ...node('2026-12-13', 82), commit: { message: 'feat: hidden launch' } }] },
  }
  const SECRETS = /secret-client-app|Confidential|hidden launch|777|github\.com/

  it('asks GitHub nothing about a repo but whether it is private', () => {
    const query = contributionsQuery('n8watkins', monthsFrom('2026-01'))
    expect(query.match(/repository\s*\{[^}]*\}/g)).toEqual(['repository { isPrivate }'])
    expect(query).not.toMatch(/\b(name|nameWithOwner|description|url|message|owner|totalRepositor\w*)\b/)
    // One request, twelve windows, each a day past its month on both sides.
    expect(query.match(/contributionsCollection\(/g)).toHaveLength(12)
    expect(query).toContain('from: "2026-01-31T00:00:00Z", to: "2026-03-01T23:59:59Z"')
  })

  it('lets nothing but numbers per day out, whatever a snapshot holds', () => {
    const a = december(win([secret, secret, row(false, node('2026-12-13', 40))]))
    expect(Object.keys(a).sort()).toEqual(['from', 'private', 'public', 'scope', 'to'])
    expect(a.private).toEqual({ '2026-12-13': 164 })
    expect(JSON.stringify(a)).not.toMatch(SECRETS)
    const html = renderToStaticMarkup(createElement(CommitSplitCard, { activity: a }))
    expect(html).toContain('data-commit-scope="all"')
    expect(html).toContain('164')
    expect(html).not.toMatch(SECRETS)
    // Nor how many private repos there are.
    expect(html).not.toMatch(/\d+ (private )?repos/)
    expect(JSON.stringify(statFigures(splitStats(a), a.scope, { builds: 3, changes: 4, releases: 5 }))).not.toMatch(/\brepos? active|\d+ repos/)
  })
})

describe('getAllCommits', () => {
  const fallback: CommitActivity = { perDay: { '2026-12-02': 3 }, from: '2026-12-01', to: '2026-12-21', repos: 1 }
  let warn = vi.spyOn(console, 'warn')
  beforeEach(() => {
    vi.useFakeTimers({ now: new Date('2026-12-21T20:00:00Z'), toFake: ['Date'] })
    vi.stubEnv('BUILD_LOG_FIXTURE', '')
    vi.stubEnv('GITHUB_TOKEN', 'test-token')
    warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
  })
  afterEach(() => {
    vi.useRealTimers()
    warn.mockRestore()
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
  })
  const answer = (body: unknown, status = 200) => {
    const fetcher = vi.fn(async (_url: string, _init: RequestInit) => new Response(JSON.stringify(body), { status }))
    vi.stubGlobal('fetch', fetcher)
    return fetcher
  }

  it('reads the year in one request', async () => {
    const fetcher = answer({ data: { user: { m11: win([row(false, node('2026-12-13', 40)), row(true, node('2026-12-13', 82))]) } } })
    const a = await getAllCommits(fallback)
    expect(fetcher).toHaveBeenCalledTimes(1)
    expect(a).toMatchObject({ scope: 'all', from: '2026-01-01', to: '2026-12-21', public: { '2026-12-13': 40 }, private: { '2026-12-13': 82 } })
  })

  it('falls back to the followed repos, and never logs what GitHub said', async () => {
    answer({ data: null, errors: [{ message: 'secret-client-app is protected' }] })
    expect(await getAllCommits(fallback)).toEqual(followedActivity(fallback))
    answer({ message: 'secret-client-app' }, 403)
    expect((await getAllCommits(fallback)).scope).toBe('followed')
    expect(warn).toHaveBeenCalledTimes(2)
    expect(JSON.stringify(warn.mock.calls)).not.toContain('secret-client-app')
  })

  it('without a token shows the followed repos and asks GitHub nothing', async () => {
    vi.stubEnv('GITHUB_TOKEN', '')
    const fetcher = answer({})
    expect((await getAllCommits(fallback)).scope).toBe('followed')
    expect(fetcher).not.toHaveBeenCalled()
  })
})

describe('the card wording', () => {
  const html = (scope: 'all' | 'partial' | 'public' | 'followed') =>
    renderToStaticMarkup(
      createElement(CommitSplitCard, {
        activity: { public: { '2026-12-13': 40 }, private: scope === 'all' || scope === 'partial' ? { '2026-12-13': 82 } : {}, from: '2026-12-01', to: '2026-12-21', scope },
      }),
    )
  it('shows both groups when both were counted', () => {
    expect(html('all')).toContain('data-legend="private"')
    expect(html('partial')).toContain('the real number is higher')
  })
  it('says public only, and draws no private half, when private work could not be seen', () => {
    for (const scope of ['public', 'followed'] as const) {
      expect(html(scope)).not.toContain('data-legend="private"')
      expect(html(scope)).toContain('Private work is not counted')
      expect(html(scope)).toContain('40 public in 21 days')
    }
  })
})

describe('splitBlocks', () => {
  it('lays a year out as two blocks of six months, the days to come as empty slots', () => {
    const blocks = splitBlocks({ public: { '2026-12-13': 40 }, private: { '2026-12-13': 82, '2026-01-01': 1 }, from: '2026-01-01', to: '2026-12-21' })
    expect(blocks.map((b) => b.months.map((m) => m.month))).toEqual([monthsFrom('2026-01', 6), monthsFrom('2026-07', 6)])
    const cells = blocks.flatMap((b) => b.weeks.flat()).filter((c) => c !== null)
    expect(cells).toHaveLength(365)
    expect(cells.filter((c) => c.future)).toHaveLength(10)
    expect(cells.find((c) => c.day === '2026-12-13')).toMatchObject({ public: 40, private: 82 })
    expect(blocks.every((b) => b.weeks.every((w) => w.length === 7))).toBe(true)
  })
})

describe('statFigures', () => {
  const activity = { public: { '2026-12-13': 40, '2026-12-14': 1 }, private: { '2026-12-13': 82 }, from: '2026-12-01', to: '2026-12-14' }
  const log = { builds: 25, changes: 319, releases: 40 }
  it('gives each figure a number, a label and one more fact', () => {
    const { figures, spoken } = statFigures(splitStats({ ...activity, scope: 'all' }), 'all', log)
    expect(figures.map((f) => `${f.value} ${f.label}, ${f.aside}`)).toEqual([
      '123 commits, on 2 of 14 days',
      '2-day streak, best 2 days',
      '122 commits, peak day, Dec 13',
      '41 public, 82 private',
      '319 changes shipped, in 25 builds',
    ])
    expect(spoken).toContain('41 in public repos and 82 in private ones')
  })
  it('says public commits when that is all it counted', () => {
    const { figures } = statFigures(splitStats({ ...activity, private: {}, scope: 'public' }), 'public', log)
    expect(figures[0]).toMatchObject({ value: '41', label: 'public commits' })
    expect(figures.some((f) => f.id === 'split')).toBe(false)
  })
})
