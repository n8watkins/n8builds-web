import type { RepoSnapshot } from '@/lib/build-log'

// The commit heatmap on the build log: GitHub-style days by weeks, plus a few
// honest totals. It reads the same snapshots as the log (lib/build-log.ts, one
// fetch and one cache), so it adds no GitHub requests. It counts the owner's
// commits to the default branch of the public repos the log follows, merge
// commits left out (a squash-merged pull request is one commit). Private repos
// are never counted, and no repo is ever named here: only numbers leave this file.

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

export type HeatCell = { day: string; count: number; /** 0 (quiet) to 4 (busiest quarter). */ level: 0 | 1 | 2 | 3 | 4 }

/** The grid: one column per week (Sunday first), `null` for the slots before `from` and after `to`. */
export type HeatGrid = { weeks: (HeatCell | null)[][]; thresholds: [number, number, number] }

/** Level cut-offs from the quiet days' own spread: a quarter each of the days that had commits. */
export function thresholdsFor(counts: number[]): [number, number, number] {
  const busy = counts.filter((n) => n > 0).sort((a, b) => a - b)
  if (!busy.length) return [1, 2, 3]
  const at = (p: number) => busy[Math.min(busy.length - 1, Math.floor(p * busy.length))]
  const q1 = at(0.25)
  const q2 = Math.max(q1, at(0.5))
  const q3 = Math.max(q2, at(0.75))
  return [q1, q2, q3]
}

export function levelOf(count: number, [a, b, c]: [number, number, number]): HeatCell['level'] {
  if (count <= 0) return 0
  if (count <= a) return 1
  if (count <= b) return 2
  if (count <= c) return 3
  return 4
}

export function heatGrid({ perDay, from, to }: Pick<CommitActivity, 'perDay' | 'from' | 'to'>): HeatGrid {
  const thresholds = thresholdsFor(Object.values(perDay))
  const weeks: (HeatCell | null)[][] = []
  let week: (HeatCell | null)[] = Array.from({ length: weekdayOf(from) }, () => null)
  for (let day = from; day <= to; day = shiftDay(day, 1)) {
    const count = perDay[day] ?? 0
    week.push({ day, count, level: levelOf(count, thresholds) })
    if (week.length === 7) {
      weeks.push(week)
      week = []
    }
  }
  if (week.length) {
    while (week.length < 7) week.push(null)
    weeks.push(week)
  }
  return { weeks, thresholds }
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

const plural = (n: number, one: string, many: string) => `${n.toLocaleString('en-US')} ${n === 1 ? one : many}`

/** The build log's own figures the board can add (the live page's three tiles). */
export type LogFigures = { builds: number; changes: number; releases: number }

/**
 * The split-flap board under the build log's heading (owner, 2026-12-17: "one pill ... that cycles
 * through the stats"): each view is two short phrases read as one line ("1,284 COMMITS" "ON 213 DAYS"),
 * upper case as on a departure board. `spoken` is every figure in full, for screen readers and as the
 * text a reader without motion can always reach.
 */
export function boardViews(stats: CommitStats, figures?: LogFigures): { views: [string, string][]; spoken: string[] } {
  const n = (v: number) => v.toLocaleString('en-US')
  const day = (d: string) =>
    new Date(`${d}T12:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })
  const views: [string, string][] = [
    [`${n(stats.total)} ${stats.total === 1 ? 'COMMIT' : 'COMMITS'}`, `ON ${n(stats.activeDays)} ${stats.activeDays === 1 ? 'DAY' : 'DAYS'}`],
    [`${n(stats.currentStreak)}-DAY STREAK`, `BEST ${n(stats.longestStreak)} ${stats.longestStreak === 1 ? 'DAY' : 'DAYS'}`],
  ]
  if (stats.busiest) views.push([`PEAK ${day(stats.busiest.day).toUpperCase()}`, `${n(stats.busiest.count)} ${stats.busiest.count === 1 ? 'COMMIT' : 'COMMITS'}`])
  views.push([`${n(stats.repos)} ${stats.repos === 1 ? 'REPO' : 'REPOS'}`, figures ? `${n(figures.builds)} BUILDS` : 'ACTIVE'])
  if (figures) views.push([`${n(figures.changes)} CHANGES`, `${n(figures.releases)} ${figures.releases === 1 ? 'RELEASE' : 'RELEASES'}`])

  const spoken = [
    `${plural(stats.total, 'commit', 'commits')} in the last ${plural(stats.span, 'day', 'days')}`,
    `${plural(stats.activeDays, 'day', 'days')} with a commit, of ${n(stats.span)}`,
    `Current streak: ${plural(stats.currentStreak, 'day', 'days')}`,
    `Longest streak: ${plural(stats.longestStreak, 'day', 'days')}${stats.longestStreakFrom ? `, from ${day(stats.longestStreakFrom)}` : ''}`,
    stats.busiest ? `Busiest day: ${plural(stats.busiest.count, 'commit', 'commits')} on ${day(stats.busiest.day)}` : 'Busiest day: none yet',
    `${plural(stats.repos, 'public repo', 'public repos')} active`,
  ]
  if (figures)
    spoken.push(
      `${plural(figures.builds, 'build', 'builds')} tracked`,
      `${plural(figures.changes, 'change', 'changes')} in 12 months`,
      `${plural(figures.releases, 'release', 'releases')} in 12 months`,
    )
  return { views, spoken }
}

/** The whole chart as one sentence, for screen readers and the figure's caption. */
export function summarize(stats: CommitStats, activity: Pick<CommitActivity, 'from' | 'to'>): string {
  const fmt = (day: string) =>
    new Date(`${day}T12:00:00Z`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
  const parts = [
    `${plural(stats.total, 'commit', 'commits')} on ${plural(stats.activeDays, 'day', 'days')} between ${fmt(activity.from)} and ${fmt(activity.to)}`,
    `across ${plural(stats.repos, 'public repo', 'public repos')}`,
  ]
  const extra: string[] = []
  if (stats.currentStreak > 0) extra.push(`a current streak of ${plural(stats.currentStreak, 'day', 'days')}`)
  if (stats.longestStreak > 0) extra.push(`a longest streak of ${plural(stats.longestStreak, 'day', 'days')}`)
  if (stats.busiest) extra.push(`a busiest day of ${plural(stats.busiest.count, 'commit', 'commits')} on ${fmt(stats.busiest.day)}`)
  return `${parts.join(' ')}${extra.length ? `, with ${extra.join(', ')}` : ''}.`
}
