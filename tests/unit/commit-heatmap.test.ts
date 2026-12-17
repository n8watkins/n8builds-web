import { describe, expect, it } from 'vitest'
import fixture from '@/tests/fixtures/build-log-github.json'
import { dayKey, getBuildLogSample, type RepoSnapshot, type SnapshotCommit } from '@/lib/build-log'
import {
  boardViews,
  commitActivity,
  commitStats,
  heatGrid,
  levelOf,
  monthTotals,
  shiftDay,
  summarize,
  thresholdsFor,
  weekdayOf,
} from '@/lib/commit-heatmap'

const commit = (date: string, parents = 1): SnapshotCommit => ({ sha: `${date}-${parents}-${Math.random()}`, message: 'x', date, author: 'n8watkins', parents, url: '' })
const snap = (repo: string, commits: SnapshotCommit[], extra: Partial<RepoSnapshot> = {}): RepoSnapshot => ({ repo, pushedAt: null, releases: [], commits, ...extra })
const window = { from: '2026-12-01', to: '2026-12-10', dayOf: dayKey }

describe('commitActivity', () => {
  it('counts per Los Angeles day, drops merges, private repos and days outside the window', () => {
    const a = activity([
      snap('a/one', [commit('2026-12-02T03:00:00Z'), commit('2026-12-02T20:00:00Z'), commit('2026-12-03T20:00:00Z', 2), commit('2026-11-30T20:00:00Z'), commit('2026-12-11T20:00:00Z')]),
      snap('a/secret', [commit('2026-12-05T20:00:00Z')], { private: true }),
      snap('a/two', [commit('2026-12-04T20:00:00Z')]),
    ])
    // 03:00Z on the 2nd is still the 1st in Los Angeles.
    expect(a.perDay).toEqual({ '2026-12-01': 1, '2026-12-02': 1, '2026-12-04': 1 })
    expect(a.repos).toBe(2)
  })

  it('never carries a repo name', () => {
    const a = activity([snap('a/secret-name', [commit('2026-12-05T20:00:00Z')], { private: true }), snap('a/other', [commit('2026-12-06T20:00:00Z')])])
    expect(JSON.stringify(a)).not.toMatch(/secret-name|a\/other/)
  })

  function activity(snaps: RepoSnapshot[]) {
    return commitActivity(snaps, window)
  }
})

describe('levels and grid', () => {
  it('cuts levels from the busy days quarters', () => {
    const t = thresholdsFor([0, 0, 1, 1, 2, 3, 5, 8, 13])
    expect(t[0]).toBeLessThanOrEqual(t[1])
    expect(t[1]).toBeLessThanOrEqual(t[2])
    expect(levelOf(0, t)).toBe(0)
    expect(levelOf(1, t)).toBe(1)
    expect(levelOf(99, t)).toBe(4)
  })

  it('lays weeks out Sunday first, padded before the start and after the end', () => {
    // 2026-12-02 is a Wednesday.
    const grid = heatGrid({ perDay: { '2026-12-02': 3 }, from: '2026-12-02', to: '2026-12-09' })
    expect(weekdayOf('2026-12-02')).toBe(3)
    expect(grid.weeks[0].slice(0, 3)).toEqual([null, null, null])
    expect(grid.weeks[0][3]?.day).toBe('2026-12-02')
    expect(grid.weeks[0][3]?.count).toBe(3)
    expect(grid.weeks.every((w) => w.length === 7)).toBe(true)
    expect(grid.weeks.flat().filter(Boolean)).toHaveLength(8)
  })
})

describe('commitStats', () => {
  const base = { from: '2026-12-01', to: '2026-12-10', repos: 2 }
  it('totals, streaks and the busiest day', () => {
    const s = commitStats({ ...base, perDay: { '2026-12-01': 1, '2026-12-02': 2, '2026-12-03': 1, '2026-12-06': 5, '2026-12-09': 1, '2026-12-10': 1 } })
    expect(s.total).toBe(11)
    expect(s.activeDays).toBe(6)
    expect(s.span).toBe(10)
    expect(s.longestStreak).toBe(3)
    expect(s.longestStreakFrom).toBe('2026-12-01')
    expect(s.currentStreak).toBe(2)
    expect(s.busiest).toEqual({ day: '2026-12-06', count: 5 })
  })

  it('keeps the streak alive through a quiet today', () => {
    expect(commitStats({ ...base, perDay: { '2026-12-08': 1, '2026-12-09': 1 } }).currentStreak).toBe(2)
    expect(commitStats({ ...base, perDay: { '2026-12-07': 1 } }).currentStreak).toBe(0)
  })

  it('handles no commits', () => {
    const s = commitStats({ ...base, perDay: {} })
    expect(s).toMatchObject({ total: 0, activeDays: 0, currentStreak: 0, longestStreak: 0, busiest: null })
    expect(summarize(s, base)).toContain('0 commits on 0 days')
  })

  it('sums months', () => {
    expect(monthTotals({ perDay: { '2026-11-30': 2, '2026-12-01': 1, '2026-12-02': 4 } })).toEqual([
      { month: '2026-11', commits: 2, days: 1 },
      { month: '2026-12', commits: 5, days: 2 },
    ])
  })

  it('shifts days across month ends', () => {
    expect(shiftDay('2026-12-31', 1)).toBe('2027-01-01')
    expect(shiftDay('2026-03-01', -1)).toBe('2026-02-28')
  })
})

describe('the recorded log', () => {
  it('carries commit activity inside the log window, from the same snapshots', async () => {
    const log = await getBuildLogSample()
    const commits = log.commits!
    expect(commits.to).toBe(dayKey(fixture.capturedAt))
    expect(Object.keys(commits.perDay).every((d) => d >= commits.from && d <= commits.to)).toBe(true)
    expect(Object.values(commits.perDay).reduce((a, b) => a + b, 0)).toBeGreaterThan(100)
    // Followed repos the fixture has no snapshot for are counted as unread, not silently dropped.
    expect(commits.unread).toBeGreaterThanOrEqual(0)
  })
})

describe('boardViews', () => {
  const stats = {
    total: 1284,
    activeDays: 213,
    span: 365,
    currentStreak: 1,
    longestStreak: 19,
    longestStreakFrom: '2026-03-02',
    busiest: { day: '2026-12-03', count: 42 },
    repos: 14,
  }

  it('gives two short upper-case phrases per view, in the owner order', () => {
    const { views } = boardViews(stats, { builds: 12, changes: 340, releases: 1 })
    expect(views).toEqual([
      ['1,284 COMMITS', 'ON 213 DAYS'],
      ['1-DAY STREAK', 'BEST 19 DAYS'],
      ['PEAK DEC 3', '42 COMMITS'],
      ['14 REPOS', '12 BUILDS'],
      ['340 CHANGES', '1 RELEASE'],
    ])
    // Short enough for a 360px phone: the board pads every phrase to the longest.
    expect(Math.max(...views.flat().map((s) => s.length))).toBeLessThanOrEqual(13)
  })

  it('says every figure in full for screen readers', () => {
    const { spoken } = boardViews(stats)
    expect(spoken).toEqual([
      '1,284 commits in the last 365 days',
      '213 days with a commit, of 365',
      'Current streak: 1 day',
      'Longest streak: 19 days, from Mar 2',
      'Busiest day: 42 commits on Dec 3',
      '14 public repos active',
    ])
  })

  it('leaves the peak day out of the board before the first commit', () => {
    const { views } = boardViews({ ...stats, total: 0, activeDays: 0, busiest: null })
    expect(views.some(([a]) => a.startsWith('PEAK'))).toBe(false)
  })
})
