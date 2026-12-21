import type { RepoSnapshot } from '@/lib/build-log'

// The commit heatmap on the build log: GitHub-style days by weeks, plus a few
// honest totals. It reads the same snapshots as the log (lib/build-log.ts, one
// fetch and one cache), so it adds no GitHub requests. It counts the owner's
// commits to the default branch of the public repos the log follows, merge
// commits left out (a squash-merged pull request is one commit). Private repos
// are never counted, and no repo is ever named here: only numbers leave this file.
// The second half of the file counts every commit, public and private apart (round 4, 2026-12-21).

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

// ---------------------------------------------------------------------------
// Every commit, public and private (owner, 2026-12-21: "commits that are private versus commits that
// I've been working on that are available ... a distinction between private and public").
//
// The numbers are GitHub's own commit contributions (commits it credits to the owner on a default or
// gh-pages branch), one row per repo and day. The query asks for nothing about a repo but whether it is
// private, and `splitActivity` adds the rows up per day, so a private repo's name, description, messages
// and even how many there are never leave this file.

/** Where the figures come from, for the card's wording: what was counted, said plainly. */
export type CommitScope =
  /** Public and private commits. */
  | 'all'
  /** Private commits too, but GitHub says some of them could not be read with this token. */
  | 'partial'
  /** The token sees no private commits: public repos only. */
  | 'public'
  /** GitHub's figures could not be read: the followed public repos' commits, from the log itself. */
  | 'followed'

/** Per-day commit counts in two groups. Numbers only. */
export type SplitActivity = {
  /** Commits in public repos per `YYYY-MM-DD` (Los Angeles days). Quiet days are absent. */
  public: Record<string, number>
  /** Commits in private repos per day. Empty unless `scope` is `all` or `partial`. */
  private: Record<string, number>
  from: string
  to: string
  scope: CommitScope
  /** Some counts are known to be missing, so the figures are a little low. */
  low?: true
}

/** The last day of a `YYYY-MM` month. */
const monthEnd = (month: string) => {
  const [y, m] = month.split('-').map(Number)
  return new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10)
}

/** `count` months from `month` (`YYYY-MM`), oldest first. */
export function monthsFrom(month: string, count = 12): string[] {
  const [y, m] = month.split('-').map(Number)
  return Array.from({ length: count }, (_, i) => new Date(Date.UTC(y, m - 1 + i, 1)).toISOString().slice(0, 7))
}

/**
 * One GraphQL request for a year of commit counts, a window per month: a window returns at most 100 repos
 * and 100 days of each, so a year in one window silently drops days, and a month never can. Each window
 * reaches a day past its month on both sides (GitHub cuts by its own clock) and `splitActivity` keeps the
 * month's own days. The dates only change with the month, so the cached answer keeps its key.
 */
export function contributionsQuery(login: string, months: string[]): string {
  const windows = months.map(
    (month, i) =>
      `m${i}: contributionsCollection(from: "${shiftDay(`${month}-01`, -1)}T00:00:00Z", to: "${shiftDay(monthEnd(month), 1)}T23:59:59Z") { ...counts }`,
  )
  return `query { user(login: ${JSON.stringify(login)}) { ${windows.join(' ')} } }
fragment counts on ContributionsCollection {
  totalCommitContributions
  restrictedContributionsCount
  commitContributionsByRepository(maxRepositories: 100) {
    repository { isPrivate }
    contributions(first: 100) { nodes { occurredAt commitCount } }
  }
}`
}

/** One month's window of the answer. Anything the token may not read can come back null. */
export type ContributionWindow = {
  totalCommitContributions: number
  restrictedContributionsCount: number
  commitContributionsByRepository: ({
    repository: { isPrivate: boolean } | null
    contributions: { nodes: ({ occurredAt: string; commitCount: number } | null)[] | null } | null
  } | null)[]
}

export type MonthWindow = { month: string; window: ContributionWindow | null }

/** Adds the windows up into two numbers per day, and says what they cover. */
export function splitActivity(
  windows: MonthWindow[],
  { from, to, dayOf }: { from: string; to: string; dayOf: (iso: string) => string },
): SplitActivity {
  const groups = { public: {} as Record<string, number>, private: {} as Record<string, number> }
  let hidden = false
  let low = false
  for (const { month, window } of windows) {
    if (!window) {
      low = true
      continue
    }
    if (window.restrictedContributionsCount > 0) hidden = true
    let read = 0
    for (const row of window.commitContributionsByRepository) {
      for (const node of row?.contributions?.nodes ?? []) {
        if (!node) continue
        read += node.commitCount
        // GitHub dates a day by its first moment in the owner's time zone; a plain UTC midnight is the day itself.
        const day = node.occurredAt.endsWith('T00:00:00Z') ? node.occurredAt.slice(0, 10) : dayOf(node.occurredAt)
        if (day.slice(0, 7) !== month || day < from || day > to) continue
        // A repo that doesn't say it is public is counted as private.
        const group = row?.repository?.isPrivate === false ? groups.public : groups.private
        group[day] = (group[day] ?? 0) + node.commitCount
      }
    }
    if (read < window.totalCommitContributions) low = true
  }
  const seesPrivate = Object.keys(groups.private).length > 0
  return { ...groups, from, to, scope: seesPrivate ? (hidden ? 'partial' : 'all') : 'public', ...(low ? { low } : {}) }
}

/** The stand-in when GitHub's figures can't be read: the followed public repos' commits. */
export const followedActivity = (a: CommitActivity): SplitActivity => ({
  public: a.perDay,
  private: {},
  from: a.from,
  to: a.to,
  scope: 'followed',
  ...(a.unread ? { low: true as const } : {}),
})

/** Whether the figures hold private commits, so the card tells the two apart. */
export const countsPrivate = (scope: CommitScope) => scope === 'all' || scope === 'partial'

const sum = (perDay: Record<string, number>) => Object.values(perDay).reduce((a, b) => a + b, 0)

/** Both groups' commits added up per day. */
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

type Level = HeatCell['level']
export type SplitCell = { day: string; public: number; private: number; publicLevel: Level; privateLevel: Level; /** Still to come. */ future?: true }
export type SplitBlock = { weeks: (SplitCell | null)[][]; months: { col: number; month: string }[] }

/**
 * The year as two blocks of six months, one above the other, so a day is twice the size it would be in one
 * long row and the whole year fits a phone without scrolling. The last month runs to its end, its days to
 * come as empty slots, so the blocks stay the same width all month.
 */
export function splitBlocks(a: Pick<SplitActivity, 'public' | 'private' | 'from' | 'to'>): SplitBlock[] {
  const cuts = { public: thresholdsFor(Object.values(a.public)), private: thresholdsFor(Object.values(a.private)) }
  const start = a.from.slice(0, 7)
  const months: string[] = []
  for (let m = start; m <= a.to.slice(0, 7); m = monthsFrom(m, 2)[1]) months.push(m)
  const half = Math.ceil(months.length / 2)
  return [months.slice(0, half), months.slice(half)]
    .filter((part) => part.length > 0)
    .map((part) => {
      const first = part[0] === start ? a.from : `${part[0]}-01`
      const last = monthEnd(part.at(-1)!)
      const days: (SplitCell | null)[] = Array.from({ length: weekdayOf(first) }, () => null)
      const labels: SplitBlock['months'] = []
      for (let day = first; day <= last; day = shiftDay(day, 1)) {
        if (day === first || day.endsWith('-01')) labels.push({ col: Math.floor(days.length / 7), month: day.slice(0, 7) })
        const pub = a.public[day] ?? 0
        const priv = a.private[day] ?? 0
        days.push({
          day,
          public: pub,
          private: priv,
          publicLevel: levelOf(pub, cuts.public),
          privateLevel: levelOf(priv, cuts.private),
          ...(day > a.to ? { future: true as const } : {}),
        })
      }
      while (days.length % 7) days.push(null)
      return { weeks: Array.from({ length: days.length / 7 }, (_, i) => days.slice(i * 7, i * 7 + 7)), months: labels }
    })
}

/** Commits per month in both groups, for the text version of the chart. */
export function splitMonths(a: Pick<SplitActivity, 'public' | 'private'>): { month: string; public: number; private: number }[] {
  const pub = new Map(monthTotals({ perDay: a.public }).map((m) => [m.month, m.commits]))
  const priv = new Map(monthTotals({ perDay: a.private }).map((m) => [m.month, m.commits]))
  return [...new Set([...pub.keys(), ...priv.keys()])].sort().map((month) => ({ month, public: pub.get(month) ?? 0, private: priv.get(month) ?? 0 }))
}

/** "40 public, 82 private", or "40 commits" when only public ones are counted. */
export function splitCount(day: { public: number; private: number }, withPrivate: boolean): string {
  if (day.public + day.private === 0) return 'No commits'
  if (!withPrivate) return plural(day.public, 'commit', 'commits')
  return `${day.public.toLocaleString('en-US')} public, ${day.private.toLocaleString('en-US')} private`
}

/** The split chart as one sentence, for screen readers. */
export function summarizeSplit(stats: SplitStats, a: Pick<SplitActivity, 'from' | 'to' | 'scope'>): string {
  const fmt = (day: string) =>
    new Date(`${day}T12:00:00Z`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
  const split = countsPrivate(a.scope)
    ? `: ${stats.public.toLocaleString('en-US')} public and ${stats.private.toLocaleString('en-US')} private`
    : ' in public repos'
  const busiest = stats.busiest ? ` The busiest day was ${fmt(stats.busiest.day)}, with ${plural(stats.busiest.count, 'commit', 'commits')}.` : ''
  return `${plural(stats.total, 'commit', 'commits')} on ${plural(stats.activeDays, 'day', 'days')} between ${fmt(a.from)} and ${fmt(a.to)}${split}.${busiest}`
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

/** The stat pill's figures (round 4), and every one in words for screen readers. */
export function statFigures(stats: SplitStats, scope: CommitScope, log: LogFigures): { figures: StatFigure[]; spoken: string[] } {
  const n = (v: number) => v.toLocaleString('en-US')
  const day = (d: string) =>
    new Date(`${d}T12:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })
  const split = countsPrivate(scope)
  const one = split ? 'commit' : 'public commit'
  const figures: StatFigure[] = [
    { id: 'commits', name: 'Commits', value: n(stats.total), label: stats.total === 1 ? one : `${one}s`, aside: `on ${n(stats.activeDays)} of ${n(stats.span)} days` },
    { id: 'streak', name: 'Streak', value: `${n(stats.currentStreak)}-day`, label: 'streak', aside: `best ${plural(stats.longestStreak, 'day', 'days')}` },
  ]
  if (stats.busiest)
    figures.push({ id: 'peak', name: 'Peak day', value: n(stats.busiest.count), label: stats.busiest.count === 1 ? 'commit' : 'commits', aside: `peak day, ${day(stats.busiest.day)}` })
  if (split) figures.push({ id: 'split', name: 'Public and private', value: n(stats.public), label: 'public', aside: `${n(stats.private)} private` })
  figures.push({
    id: 'changes',
    name: 'Changes shipped',
    value: n(log.changes),
    label: `${log.changes === 1 ? 'change' : 'changes'} shipped`,
    aside: `in ${plural(log.builds, 'build', 'builds')}`,
  })

  const spoken = [
    `${plural(stats.total, one, `${one}s`)} in the last ${plural(stats.span, 'day', 'days')}`,
    ...(split ? [`${n(stats.public)} in public repos and ${n(stats.private)} in private ones`] : []),
    `${plural(stats.activeDays, 'day', 'days')} with a commit, of ${n(stats.span)}`,
    `Current streak: ${plural(stats.currentStreak, 'day', 'days')}`,
    `Longest streak: ${plural(stats.longestStreak, 'day', 'days')}${stats.longestStreakFrom ? `, from ${day(stats.longestStreakFrom)}` : ''}`,
    ...(stats.busiest ? [`Busiest day: ${plural(stats.busiest.count, 'commit', 'commits')} on ${day(stats.busiest.day)}`] : []),
    `${plural(log.changes, 'change', 'changes')} shipped in 12 months, in ${plural(log.builds, 'build', 'builds')}`,
    `${plural(log.releases, 'release', 'releases')} in 12 months`,
  ]
  return { figures, spoken }
}
