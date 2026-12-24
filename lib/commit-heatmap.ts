import type { RepoSnapshot } from '@/lib/build-log'

// The build log's commit numbers. The first half counts the followed repos' commits from the same
// snapshots as the log (lib/build-log.ts, one fetch and one cache): the owner's commits to the default
// branch of the public repos, merge commits left out (a squash-merged pull request is one commit).
// Private repos are never counted there, and no repo is ever named: only numbers leave this file. It
// stands in when GitHub's contributions can't be read (lib/contributions.ts), whose public and private
// counts the second half adds up.

/** What the build log carries about commits. Counts only. */
export type CommitActivity = {
  /** Commits per `YYYY-MM-DD` (Los Angeles days), from `from` to `to`. Quiet days are absent. */
  perDay: Record<string, number>
  /** First day the figures are whole for: the window's start, or the day after an incomplete read. */
  from: string
  /** Today, in the log's time zone. */
  to: string
  /** Public repos with at least one commit in the window. A number only. */
  repos: number
  /** Followed repos GitHub could not serve on this read: their commits are missing from the counts. */
  unread?: number
}

/** `YYYY-MM-DD` shifted by `days`. */
export function shiftDay(day: string, days: number): string {
  const d = new Date(`${day}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

/** 0 (Sunday) to 6 (Saturday) for a `YYYY-MM-DD` day. */
export const weekdayOf = (day: string) => new Date(`${day}T12:00:00Z`).getUTCDay()

/**
 * Commits per day across the snapshots: public repos only, no merge commits, inside `from`..`to`.
 * `dayOf` turns a commit's timestamp into the owner's day (the log's `dayKey`); it is passed in
 * so this file doesn't import the log, which imports it.
 */
export function commitActivity(
  snapshots: RepoSnapshot[],
  { from, to, dayOf }: { from: string; to: string; dayOf: (iso: string) => string },
): CommitActivity {
  const perDay: Record<string, number> = {}
  let repos = 0
  for (const snap of snapshots) {
    if (snap.private) continue
    let any = false
    for (const c of snap.commits) {
      if (c.parents > 1) continue
      const day = dayOf(c.date)
      if (day < from || day > to) continue
      perDay[day] = (perDay[day] ?? 0) + 1
      any = true
    }
    if (any) repos++
  }
  return { perDay, from, to, repos }
}

export type CommitStats = {
  total: number
  activeDays: number
  /** Days from `from` to `to`. */
  span: number
  /** Days in a row with a commit up to today (yesterday counts while today is quiet). */
  currentStreak: number
  longestStreak: number
  longestStreakFrom: string | null
  busiest: { day: string; count: number } | null
  repos: number
}

export function commitStats({ perDay, from, to, repos }: CommitActivity): CommitStats {
  let total = 0
  let activeDays = 0
  let span = 0
  let run = 0
  let runFrom = from
  let longest = 0
  let longestFrom: string | null = null
  let busiest: CommitStats['busiest'] = null
  for (let day = from; day <= to; day = shiftDay(day, 1)) {
    span++
    const n = perDay[day] ?? 0
    if (n > 0) {
      total += n
      activeDays++
      if (run === 0) runFrom = day
      run++
      if (run > longest) {
        longest = run
        longestFrom = runFrom
      }
      if (!busiest || n > busiest.count) busiest = { day, count: n }
    } else {
      run = 0
    }
  }
  // Today still open: the streak runs to yesterday, so it doesn't read 0 every morning.
  let current = 0
  let day = (perDay[to] ?? 0) > 0 ? to : shiftDay(to, -1)
  while (day >= from && (perDay[day] ?? 0) > 0) {
    current++
    day = shiftDay(day, -1)
  }
  return { total, activeDays, span, currentStreak: current, longestStreak: longest, longestStreakFrom: longestFrom, busiest, repos }
}

/** Commits per month (`YYYY-MM`, oldest first), for the text version of the chart. */
export function monthTotals({ perDay }: Pick<CommitActivity, 'perDay'>): { month: string; commits: number; days: number }[] {
  const months = new Map<string, { commits: number; days: number }>()
  for (const [day, n] of Object.entries(perDay)) {
    const m = months.get(day.slice(0, 7)) ?? { commits: 0, days: 0 }
    m.commits += n
    m.days++
    months.set(day.slice(0, 7), m)
  }
  return [...months].sort(([a], [b]) => a.localeCompare(b)).map(([month, v]) => ({ month, ...v }))
}

/** The build log's own figures, which the stat pill adds to the commit ones. */
export type LogFigures = { builds: number; changes: number; releases: number }

// ---------------------------------------------------------------------------
// Public and private work apart (owner, 2026-12-21: "a distinction between private and public").

/** Per-day counts in two groups. Numbers only. */
export type SplitActivity = {
  /** Public work per `YYYY-MM-DD` (Los Angeles days). Quiet days are absent. */
  public: Record<string, number>
  /** Private work per day. */
  private: Record<string, number>
  from: string
  to: string
}

/** `count` months from `month` (`YYYY-MM`), oldest first. */
export function monthsFrom(month: string, count = 12): string[] {
  const [y, m] = month.split('-').map(Number)
  return Array.from({ length: count }, (_, i) => new Date(Date.UTC(y, m - 1 + i, 1)).toISOString().slice(0, 7))
}

const sum = (perDay: Record<string, number>) => Object.values(perDay).reduce((a, b) => a + b, 0)

/** Both groups added up per day. */
export function allPerDay(a: Pick<SplitActivity, 'public' | 'private'>): Record<string, number> {
  const all = { ...a.public }
  for (const [day, n] of Object.entries(a.private)) all[day] = (all[day] ?? 0) + n
  return all
}

export type SplitStats = Omit<CommitStats, 'repos'> & { public: number; private: number }

export function splitStats(a: SplitActivity): SplitStats {
  const { total, activeDays, span, currentStreak, longestStreak, longestStreakFrom, busiest } = commitStats({
    perDay: allPerDay(a),
    from: a.from,
    to: a.to,
    repos: 0,
  })
  return { total, activeDays, span, currentStreak, longestStreak, longestStreakFrom, busiest, public: sum(a.public), private: sum(a.private) }
}

/** Commits per month in both groups, for the text version of the chart. */
export function splitMonths(a: Pick<SplitActivity, 'public' | 'private'>): { month: string; public: number; private: number }[] {
  const pub = new Map(monthTotals({ perDay: a.public }).map((m) => [m.month, m.commits]))
  const priv = new Map(monthTotals({ perDay: a.private }).map((m) => [m.month, m.commits]))
  return [...new Set([...pub.keys(), ...priv.keys()])].sort().map((month) => ({ month, public: pub.get(month) ?? 0, private: priv.get(month) ?? 0 }))
}

/** One figure of the stat pill: a number, what it counts, and one more fact beside it. */
export type StatFigure = {
  id: 'commits' | 'streak' | 'peak' | 'split' | 'changes'
  /** What it is, for a button that shows it. */
  name: string
  value: string
  label: string
  aside: string
}
