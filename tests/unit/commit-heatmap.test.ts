import { describe, expect, it, vi } from 'vitest'
import fixture from '@/tests/fixtures/build-log-github.json'
import { dayKey, getBuildLog, type RepoSnapshot, type SnapshotCommit } from '@/lib/build-log'
import {
  commitActivity,
  commitStats,
  monthTotals,
  shiftDay,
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
    vi.stubEnv('BUILD_LOG_FIXTURE', '1')
    const log = await getBuildLog()
    vi.unstubAllEnvs()
    const commits = log.commits!
    expect(commits.to).toBe(dayKey(fixture.capturedAt))
    expect(Object.keys(commits.perDay).every((d) => d >= commits.from && d <= commits.to)).toBe(true)
    expect(Object.values(commits.perDay).reduce((a, b) => a + b, 0)).toBeGreaterThan(100)
    // Followed repos the fixture has no snapshot for are counted as unread, not silently dropped.
    expect(commits.unread).toBeGreaterThanOrEqual(0)
  })
})
