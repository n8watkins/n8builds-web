import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import ActivityCard from '@/components/log/ActivityCard'
import { dayKey, getActivity } from '@/lib/build-log'
import type { CommitActivity } from '@/lib/commit-heatmap'
import {
  activityFigures,
  activityFrom,
  activityGrid,
  activityInWords,
  activityMonths,
  activityQuery,
  dailyActivity,
  dayInWords,
  followedCommits,
  monthWindows,
  pageTotals,
  type ActivityAnswer,
  type ActivityMonth,
  type ActivityWindow,
  type DailyActivity,
} from '@/lib/contributions'

// Six months of contributions, public and private apart (round 5 of the build log). Private is what is left of a
// day's total once its public rows are taken out, and only numbers per day may leave lib/contributions.ts.

const empty: ActivityWindow = {
  commitContributionsByRepository: [],
  issueContributionsByRepository: [],
  pullRequestContributionsByRepository: [],
  pullRequestReviewContributionsByRepository: [],
  repositoryContributions: { nodes: [] },
}
const commits = (isPrivate: boolean, day: string, commitCount: number) => ({
  repository: { isPrivate },
  contributions: { nodes: [{ occurredAt: `${day}T08:00:00Z`, commitCount }] },
})
const events = (isPrivate: boolean, times: string[]) => ({
  repository: { isPrivate },
  contributions: { totalCount: times.length, nodes: times.slice(0, 100).map((occurredAt) => ({ occurredAt })) },
  rest: { nodes: times.slice(-100).map((occurredAt) => ({ occurredAt })) },
})
/** December: daily totals, and what each window holds (window 4 is December 13 to 15). */
const december = (totals: Record<string, number>, windows: Record<number, Partial<ActivityWindow>> = {}): ActivityMonth => {
  const contributionDays = Object.entries(totals).map(([date, contributionCount]) => ({ date, contributionCount }))
  const answer: ActivityAnswer = { calendar: { contributionCalendar: { weeks: [{ contributionDays }] } } }
  monthWindows('2026-12').forEach((_, i) => (answer[`w${i}`] = { ...empty, ...windows[i] }))
  return { month: '2026-12', answer }
}
const range = { from: '2026-12-01', to: '2026-12-21', dayOf: dayKey }

describe('the window', () => {
  it('is six months back, to the day', () => {
    expect(activityFrom('2026-12-21')).toBe('2026-06-22')
    expect(activityFrom('2026-03-10')).toBe('2025-09-11')
    // No August 31 plus six months: the month's last day stands in.
    expect(activityFrom('2026-08-31')).toBe('2026-03-01')
  })
  it('names every month it touches', () => {
    expect(activityMonths('2026-06-22', '2026-12-21')).toEqual(['2026-06', '2026-07', '2026-08', '2026-09', '2026-10', '2026-11', '2026-12'])
    expect(activityMonths('2026-03-01', '2026-08-31')).toHaveLength(6)
    expect(activityMonths('2025-09-11', '2026-03-10').at(-1)).toBe('2026-03')
  })
  it('covers each day of a month in exactly one window', () => {
    for (const [month, days] of [['2026-12', 31], ['2027-02', 28], ['2028-02', 29]] as const) {
      const windows = monthWindows(month)
      expect(windows[0].from).toBe(`${month}-01`)
      expect(windows.at(-1)!.to).toBe(`${month}-${days}`)
      const covered = windows.reduce((n, w) => n + (Date.parse(w.to) - Date.parse(w.from)) / 86_400_000 + 1, 0)
      expect(covered).toBe(days)
    }
  })
})

describe('dailyActivity', () => {
  it('takes private work as the day total less its public rows, whatever private rows the token can see', () => {
    const totals = { '2026-12-13': 130, '2026-12-14': 2, '2026-12-15': 9, '2026-11-30': 50, '2026-12-22': 50 }
    const open = { commitContributionsByRepository: [commits(false, '2026-12-13', 40), commits(false, '2026-12-14', 2)] }
    const seen = { commitContributionsByRepository: [...open.commitContributionsByRepository, commits(true, '2026-12-13', 82)] }
    const a = dailyActivity([december(totals, { 4: open })], range)
    expect(a).toEqual({
      public: { '2026-12-13': 40, '2026-12-14': 2 },
      private: { '2026-12-13': 90, '2026-12-15': 9 },
      from: '2026-12-01',
      to: '2026-12-21',
      counts: 'all',
      totals: 'api',
    })
    expect(dailyActivity([december(totals, { 4: seen })], range)).toEqual(a)
  })

  it('counts public pull requests, issues, reviews and new repos on their Los Angeles day', () => {
    const at = '2026-12-14T07:30:00Z' // 11:30 pm on December 13 in Los Angeles
    const a = dailyActivity(
      [
        december(
          { '2026-12-13': 6 },
          {
            4: {
              issueContributionsByRepository: [events(false, [at])],
              pullRequestContributionsByRepository: [events(false, [at]), events(true, [at])],
              pullRequestReviewContributionsByRepository: [events(false, [at])],
              repositoryContributions: { nodes: [{ occurredAt: at, repository: { isPrivate: false } }, { occurredAt: at, repository: { isPrivate: true } }] },
            },
          },
        ),
      ],
      range,
    )
    expect(a.public).toEqual({ '2026-12-13': 4 })
    expect(a.private).toEqual({ '2026-12-13': 2 })
  })

  it('counts a day once when two windows reach over it', () => {
    const row = { commitContributionsByRepository: [commits(false, '2026-12-13', 5)] }
    expect(dailyActivity([december({ '2026-12-13': 5 }, { 3: row, 4: row })], range)).toMatchObject({ public: { '2026-12-13': 5 }, private: {} })
  })

  it('reads past the first hundred from the other end, and says so when that is not enough', () => {
    const times = (count: number) => Array.from({ length: count }, (_, i) => new Date(Date.parse('2026-12-13T20:00:00Z') + i * 1000).toISOString())
    const month = (count: number) => december({ '2026-12-13': 300 }, { 4: { pullRequestContributionsByRepository: [events(false, times(count))] } })
    const near = dailyActivity([month(171)], range)
    expect(near.public).toEqual({ '2026-12-13': 171 })
    expect(near.private).toEqual({ '2026-12-13': 129 })
    expect(near.rough).toBeUndefined()
    expect(dailyActivity([month(250)], range).rough).toBe(true)
  })

  it('never counts a repo that does not say it is public as public', () => {
    const row = { ...commits(false, '2026-12-13', 7), repository: null }
    expect(dailyActivity([december({ '2026-12-13': 7 }, { 4: { commitContributionsByRepository: [row] } })], range)).toMatchObject({ public: {}, private: { '2026-12-13': 7 } })
  })

  it('refuses an answer with a hole in it, which would turn public work into private', () => {
    const month = december({ '2026-12-13': 7 })
    month.answer.w4 = null
    expect(() => dailyActivity([month], range)).toThrow('left part of 2026-12 out')
    expect(() => dailyActivity([{ ...month, answer: { ...month.answer, calendar: null } }], range)).toThrow('no daily totals')
  })

  describe('against the public page', () => {
    const open = { 4: { commitContributionsByRepository: [commits(false, '2026-12-13', 40)] } }
    it('uses the page when the API leaves private work out', () => {
      const a = dailyActivity([december({ '2026-12-13': 40 }, open)], { ...range, page: { '2026-12-13': 130, '2026-12-14': 3, '2026-01-01': 999 } })
      expect(a).toMatchObject({ counts: 'all', totals: 'page', public: { '2026-12-13': 40 }, private: { '2026-12-13': 90, '2026-12-14': 3 } })
    })
    it('stays with the API when the two agree but for timing, or the page is out', () => {
      const month = december({ '2026-12-13': 130 }, open)
      expect(dailyActivity([month], { ...range, page: { '2026-12-13': 131 } })).toMatchObject({ totals: 'api', private: { '2026-12-13': 90 } })
      expect(dailyActivity([month], { ...range, page: null }).totals).toBe('api')
    })
    it('is public only when neither has any private work', () => {
      const a = dailyActivity([december({ '2026-12-13': 40 }, open)], { ...range, page: { '2026-12-13': 40 } })
      expect(a).toMatchObject({ counts: 'public', private: {} })
    })
  })
})

describe('pageTotals', () => {
  it('reads each day of the public grid', () => {
    const html = `
      <td tabindex="0" data-ix="1" style="width: 11px" data-date="2026-12-13" id="contribution-day-component-0-1" data-level="4" class="ContributionCalendar-day"></td>
      <tool-tip id="tooltip-a" for="contribution-day-component-0-1" popover="manual" class="sr-only">1,234 contributions on December 13th.</tool-tip>
      <td data-date="2026-12-14" id="contribution-day-component-1-1"></td><tool-tip for="contribution-day-component-1-1">1 contribution on December 14th.</tool-tip>
      <td data-date="2026-12-15" id="contribution-day-component-2-1"></td><tool-tip for="contribution-day-component-2-1">No contributions on December 15th.</tool-tip>
      <tool-tip for="something-else">5 contributions</tool-tip>`
    expect(pageTotals(html)).toEqual({ '2026-12-13': 1234, '2026-12-14': 1, '2026-12-15': 0 })
    expect(pageTotals('<html>Not today</html>')).toEqual({})
  })
})

describe('privacy', () => {
  it('asks GitHub nothing about a repo but whether it is private', () => {
    const query = activityQuery('n8watkins', '2026-12')
    expect(new Set(query.match(/repository\s*\{[^}]*\}/g))).toEqual(new Set(['repository { isPrivate }']))
    expect(query).not.toMatch(/\b(name|nameWithOwner|description|url|title|message|owner)\b/)
    expect(query).toContain('w0: contributionsCollection(from: "2026-11-30T00:00:00Z", to: "2026-12-04T23:59:59Z")')
  })
  it('lets nothing but numbers per day out, whatever GitHub sends', () => {
    const secret = { ...commits(true, '2026-12-13', 82), repository: { isPrivate: true, name: 'secret-client-app', url: 'https://github.com/n8watkins/secret-client-app' } }
    const a = dailyActivity([december({ '2026-12-13': 122 }, { 4: { commitContributionsByRepository: [secret, commits(false, '2026-12-13', 40)] } })], range)
    expect(Object.keys(a).sort()).toEqual(['counts', 'from', 'private', 'public', 'to', 'totals'])
    expect(JSON.stringify(a) + renderToStaticMarkup(createElement(ActivityCard, { activity: a }))).not.toMatch(/secret|github\.com/)
  })
})

describe('getActivity', () => {
  const fallback: CommitActivity = { perDay: { '2026-12-02': 3, '2026-02-02': 8 }, from: '2026-01-01', to: '2026-12-21', repos: 1 }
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
  /** GitHub, answering every month as `user` does, and the public page with `page`. */
  const github = (user: (month: string) => unknown, page: Response | (() => Response) = new Response('', { status: 429 })) => {
    const fetcher = vi.fn(async (url: string, init: RequestInit) => {
      if (url.startsWith('https://github.com/')) return typeof page === 'function' ? page() : page
      const month = /w1: contributionsCollection\(from: "(\d{4}-\d{2})/.exec(JSON.parse(String(init.body)).query)![1]
      return new Response(JSON.stringify({ data: { user: user(month) } }))
    })
    vi.stubGlobal('fetch', fetcher)
    return fetcher
  }
  const quiet = (month: string) => {
    const answer: ActivityAnswer = { calendar: { contributionCalendar: { weeks: [] } } }
    monthWindows(month).forEach((_, i) => (answer[`w${i}`] = empty))
    return answer
  }
  const user = (month: string) => (month === '2026-12' ? december({ '2026-12-13': 130 }, { 4: { commitContributionsByRepository: [commits(false, '2026-12-13', 40)] } }).answer : quiet(month))

  it('reads a request per month and the page once, and does without the page', async () => {
    const fetcher = github(user)
    const a = await getActivity(fallback)
    expect(fetcher).toHaveBeenCalledTimes(8)
    expect(a).toMatchObject({ counts: 'all', totals: 'api', from: '2026-06-22', to: '2026-12-21', public: { '2026-12-13': 40 }, private: { '2026-12-13': 90 } })
    // The token goes to the API only.
    const page = fetcher.mock.calls.find(([url]) => url.startsWith('https://github.com/'))!
    expect(JSON.stringify(page[1].headers)).not.toContain('test-token')
  })

  it('falls back to the followed public commits, in the same six months', async () => {
    github(() => null)
    const a = await getActivity(fallback)
    expect(a).toEqual(followedCommits(fallback))
    expect(a).toMatchObject({ counts: 'commits', from: '2026-06-22', public: { '2026-12-02': 3 }, private: {} })
  })

  it('without a token shows the followed repos and sends nothing to the API', async () => {
    vi.stubEnv('GITHUB_TOKEN', '')
    const fetcher = github(user)
    expect((await getActivity(fallback)).counts).toBe('commits')
    expect(fetcher.mock.calls.every(([url]) => url.startsWith('https://github.com/'))).toBe(true)
  })
})

const sample: DailyActivity = {
  public: { '2026-12-13': 40, '2026-12-14': 1, '2026-12-16': 99 },
  private: { '2026-12-13': 82, '2026-12-15': 6, '2026-12-16': 1 },
  from: '2026-12-01',
  to: '2026-12-21',
  counts: 'all',
}

describe('activityGrid', () => {
  const grid = activityGrid(sample)
  const cell = (day: string) => grid.weeks.flat().find((c) => c?.day === day)!
  it('colors a day by what it holds, and splits one with both', () => {
    expect(cell('2026-12-14')).toMatchObject({ kind: 'public', level: 1 })
    expect(cell('2026-12-15')).toMatchObject({ kind: 'private', level: 1 })
    expect(cell('2026-12-13')).toMatchObject({ kind: 'both', level: 3, share: 33 })
    expect(cell('2026-12-01')).toMatchObject({ kind: 'none', level: 0 })
    // One private commit beside 99 public ones still shows.
    expect(cell('2026-12-16').share).toBe(75)
  })
  it('is one row of whole weeks', () => {
    expect(grid.weeks.every((w) => w.length === 7)).toBe(true)
    expect(grid.weeks.flat().filter(Boolean)).toHaveLength(21)
    const half = activityGrid({ public: {}, private: {}, from: '2026-06-22', to: '2026-12-21' })
    expect(half.weeks).toHaveLength(27)
    // June's nine days leave their name out: July's would sit on it.
    expect(half.months.map((m) => m.month)).toEqual(['2026-07', '2026-08', '2026-09', '2026-10', '2026-11', '2026-12'])
  })
})

describe('the words', () => {
  const html = (activity: DailyActivity) => renderToStaticMarkup(createElement(ActivityCard, { activity }))
  it('gives both numbers for a day and for the card', () => {
    expect(dayInWords({ public: 40, private: 82 }, 'all')).toBe('122 contributions: 40 public, 82 private')
    expect(dayInWords({ public: 0, private: 0 }, 'all')).toBe('No contributions')
    expect(activityInWords(sample)).toBe(
      '229 contributions on 4 days between December 1, 2026 and December 21, 2026: 140 public and 89 private. The busiest day was December 13, 2026, with 122 contributions.',
    )
    expect(html(sample)).toContain('data-legend="private"')
  })
  it('says public only, with no private color, when private work can not be counted', () => {
    for (const counts of ['public', 'commits'] as const) {
      const out = html({ ...sample, private: {}, counts })
      expect(out).not.toContain('data-legend="private"')
      expect(out).toContain('Private work is not counted')
    }
    expect(html({ ...sample, private: {}, counts: 'commits' })).toContain('Commits, day by day')
  })
  it('gives the pill the same numbers as the card', () => {
    const { figures, spoken } = activityFigures(sample, { builds: 25, changes: 319, releases: 40 })
    expect(figures.map((f) => `${f.value} ${f.label}, ${f.aside}`)).toEqual([
      '229 contributions, on 4 of 21 days',
      '0-day streak, best 4 days',
      '122 on Dec 13, the peak day',
      '140 public, 89 private',
      '319 changes shipped, in 25 builds',
    ])
    expect(spoken).toContain('140 in public repos and 89 in private ones')
    const open = activityFigures({ ...sample, private: {}, counts: 'commits' }, { builds: 25, changes: 319, releases: 40 }).figures
    expect(open[0]).toMatchObject({ value: '140', label: 'public commits' })
    expect(open.some((f) => f.id === 'split')).toBe(false)
  })
})
