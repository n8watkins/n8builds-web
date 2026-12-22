import {
  allPerDay,
  monthsFrom,
  shiftDay,
  splitStats,
  weekdayOf,
  type CommitActivity,
  type LogFigures,
  type SplitActivity,
  type SplitStats,
  type StatFigure,
} from '@/lib/commit-heatmap'

// The last six months of GitHub contributions, private and public apart (build log round 5, 2026-12-21).
//
// GitHub shares the owner's private work as an anonymous count: a day's total on his contribution calendar
// includes it, for any viewer, because his profile has private contributions turned on. What is public can be
// read row by row. So private = the day's total minus its public rows, and no wider token is needed.
//
// "Contributions" is GitHub's word and count: commits on a main branch, pull requests, issues, reviews and
// new repos. The private part can't be split further, so nothing here calls it commits. The query asks of a
// repo only whether it is private, and only numbers per day leave this file.

/** How many months the chart covers. */
export const MONTHS = 6
/**
 * GitHub returns 100 rows per repo and window from either end, and busy repos see more than that in a week.
 * Three days (five with the margins below) stays well inside 200.
 */
const WINDOW_DAYS = 3

export type DailyActivity = Pick<SplitActivity, 'public' | 'private' | 'from' | 'to'> & {
  /**
   * What was counted: `all` is contributions, public and private; `public` is contributions with no private
   * ones to be seen; `commits` is the stand-in, the log's own commits to the public repos it follows.
   */
  counts: 'all' | 'public' | 'commits'
  /** Whose daily totals were used: GitHub's API, or its public profile page. */
  totals?: 'api' | 'page'
  /** Some counts are known to be missing or in the wrong group, so the split is a little off. */
  rough?: true
}

/** The day the chart starts on: the day after this one, six months back (June 22 for December 21). */
export function activityFrom(today: string): string {
  const [y, m, d] = today.split('-').map(Number)
  const last = new Date(Date.UTC(y, m - MONTHS, 0)).getUTCDate()
  const back = new Date(Date.UTC(y, m - 1 - MONTHS, Math.min(d, last)))
  return shiftDay(back.toISOString().slice(0, 10), 1)
}

/** The months the chart touches, oldest first (`YYYY-MM`). */
export function activityMonths(from: string, to: string): string[] {
  return monthsFrom(from.slice(0, 7), MONTHS + 1).filter((m) => m <= to.slice(0, 7))
}

type Window = { from: string; to: string }

/** A month in windows of three days. Whole months, so a request (and its cached answer) only changes with the month. */
export function monthWindows(month: string): Window[] {
  const next = `${monthsFrom(month, 2)[1]}-01`
  const windows: Window[] = []
  for (let day = `${month}-01`; day < next; day = shiftDay(day, WINDOW_DAYS)) {
    const end = shiftDay(day, WINDOW_DAYS - 1)
    windows.push({ from: day, to: end < next ? end : shiftDay(next, -1) })
  }
  return windows
}

/**
 * One GraphQL request for a month: the calendar's daily totals, and the rows behind them in short windows.
 * Each window reaches a day further on both sides, since GitHub cuts by its own clock; `dailyActivity`
 * keeps the window's own days.
 */
export function activityQuery(login: string, month: string): string {
  const range = (w: Window) => `contributionsCollection(from: "${shiftDay(w.from, -1)}T00:00:00Z", to: "${shiftDay(w.to, 1)}T23:59:59Z")`
  const windows = monthWindows(month)
  const rows = (kind: string) =>
    `${kind}ContributionsByRepository(maxRepositories: 100) { repository { isPrivate } contributions(first: 100) { totalCount nodes { occurredAt } } rest: contributions(last: 100) { nodes { occurredAt } } }`
  return `query { user(login: ${JSON.stringify(login)}) {
  calendar: ${range({ from: windows[0].from, to: windows.at(-1)!.to })} { contributionCalendar { weeks { contributionDays { date contributionCount } } } }
  ${windows.map((w, i) => `w${i}: ${range(w)} { ...rows }`).join('\n  ')}
} }
fragment rows on ContributionsCollection {
  commitContributionsByRepository(maxRepositories: 100) { repository { isPrivate } contributions(first: 100) { nodes { occurredAt commitCount } } }
  ${rows('issue')}
  ${rows('pullRequest')}
  ${rows('pullRequestReview')}
  repositoryContributions(first: 100) { nodes { occurredAt repository { isPrivate } } }
}`
}

type Nodes<T> = { nodes: (T | null)[] | null } | null
type RepoRow = { repository: { isPrivate: boolean } | null }
type EventRow = RepoRow & { contributions: ({ totalCount: number } & NonNullable<Nodes<{ occurredAt: string }>>) | null; rest: Nodes<{ occurredAt: string }> }

export type ActivityWindow = {
  commitContributionsByRepository: ((RepoRow & { contributions: Nodes<{ occurredAt: string; commitCount: number }> }) | null)[]
  issueContributionsByRepository: (EventRow | null)[]
  pullRequestContributionsByRepository: (EventRow | null)[]
  pullRequestReviewContributionsByRepository: (EventRow | null)[]
  repositoryContributions: Nodes<{ occurredAt: string } & RepoRow>
}

/** GitHub's answer for a month: `calendar`, and `w0`, `w1`... for its windows. */
export type ActivityAnswer = {
  calendar: { contributionCalendar: { weeks: { contributionDays: { date: string; contributionCount: number }[] }[] } } | null
} & { [window: `w${number}`]: ActivityWindow | null }

export type ActivityMonth = { month: string; answer: ActivityAnswer }

/**
 * Daily totals from GitHub's public contributions page, the grid anyone sees on his profile. It needs no
 * token, and files late evening work a day apart from the API now and then.
 */
export function pageTotals(html: string): Record<string, number> {
  const days = new Map<string, string>()
  for (const [tag] of html.matchAll(/<td\b[^>]*>/g)) {
    const day = /\bdata-date="(\d{4}-\d{2}-\d{2})"/.exec(tag)?.[1]
    const id = /\bid="([^"]+)"/.exec(tag)?.[1]
    if (day && id) days.set(id, day)
  }
  const totals: Record<string, number> = {}
  for (const [, id, count] of html.matchAll(/<tool-tip\b[^>]*\bfor="([^"]+)"[^>]*>\s*([\d,]+|No) contributions?\b/g)) {
    const day = days.get(id)
    if (day) totals[day] = count === 'No' ? 0 : Number(count.replaceAll(',', ''))
  }
  return totals
}

/**
 * Public and private contributions per day. `page` is the public page's totals, when it could be read: they
 * stand in for the API's when those come up short, which is how a token GitHub shows no private counts would look.
 * Throws when a window is missing, because its public work would then be counted as private.
 */
export function dailyActivity(
  months: ActivityMonth[],
  { from, to, dayOf, page }: { from: string; to: string; dayOf: (iso: string) => string; page?: Record<string, number> | null },
): DailyActivity {
  const api: Record<string, number> = {}
  const open: Record<string, number> = {}
  let rough = false
  for (const { month, answer } of months) {
    if (!answer.calendar) throw new Error(`GitHub sent no daily totals for ${month}`)
    for (const { date, contributionCount } of answer.calendar.contributionCalendar.weeks.flatMap((w) => w.contributionDays))
      if (date.startsWith(month) && date >= from && date <= to) api[date] = contributionCount

    monthWindows(month).forEach((w, i) => {
      const rows = answer[`w${i}`]
      if (!rows) throw new Error(`GitHub left part of ${month} out`)
      const add = (repo: RepoRow['repository'], day: string, count: number) => {
        // Only a repo that says it is public counts as public.
        if (repo?.isPrivate !== false || day < w.from || day > w.to || day < from || day > to) return
        open[day] = (open[day] ?? 0) + count
      }
      for (const row of rows.commitContributionsByRepository)
        for (const node of row?.contributions?.nodes ?? [])
          // Commits carry a day, not a time: its first moment in his time zone, or a plain UTC midnight.
          if (node) add(row!.repository, node.occurredAt.endsWith('T00:00:00Z') ? node.occurredAt.slice(0, 10) : dayOf(node.occurredAt), node.commitCount)
      const events = [...rows.issueContributionsByRepository, ...rows.pullRequestContributionsByRepository, ...rows.pullRequestReviewContributionsByRepository]
      for (const row of events) {
        const total = row?.contributions?.totalCount ?? 0
        // Past the first hundred, the rest comes from the other end of the list.
        const rest = total > 100 ? (row!.rest?.nodes ?? []).slice(-(total - 100)) : []
        const nodes = [...(row?.contributions?.nodes ?? []), ...rest].filter((node) => node !== null)
        // A row that can't be read lands in the private part, so the card says the split is a little off.
        if (nodes.length < total && row?.repository?.isPrivate !== true) rough = true
        for (const node of nodes) add(row!.repository, dayOf(node.occurredAt), 1)
      }
      for (const node of rows.repositoryContributions?.nodes ?? []) if (node) add(node.repository, dayOf(node.occurredAt), 1)
    })
  }

  const total = (perDay: Record<string, number>) => Object.entries(perDay).reduce((n, [day, v]) => (day >= from && day <= to ? n + v : n), 0)
  // The two are read at different moments, so a small difference is only timing.
  const totals = page && total(page) > total(api) * 1.02 ? 'page' : 'api'
  const perDay = totals === 'page' ? page! : api
  const hidden: Record<string, number> = {}
  for (const [day, n] of Object.entries(perDay)) {
    const rest = n - (open[day] ?? 0)
    if (rest > 0 && day >= from && day <= to) hidden[day] = rest
  }
  return { public: open, private: hidden, from, to, counts: Object.keys(hidden).length ? 'all' : 'public', totals, ...(rough ? { rough } : {}) }
}

/** The stand-in when GitHub's counts can't be read: the log's own commits to public repos, over the same six months. */
export function followedCommits(a: CommitActivity): DailyActivity {
  const start = activityFrom(a.to)
  const from = a.from > start ? a.from : start
  return {
    public: Object.fromEntries(Object.entries(a.perDay).filter(([day]) => day >= from && day <= a.to)),
    private: {},
    from,
    to: a.to,
    counts: 'commits',
    ...(a.unread ? { rough: true as const } : {}),
  }
}

export const activityStats = (a: DailyActivity): SplitStats => splitStats({ ...a, scope: 'all' })

export type ActivityCell = {
  day: string
  public: number
  private: number
  /** 0 (nothing) to 3 (the busiest third of the days with work), by the day's total. */
  level: 0 | 1 | 2 | 3
  /** Which kinds the day has, and so its color; a day with both is split between the two. */
  kind: 'none' | 'public' | 'private' | 'both'
  /** Public work's part of a split day in percent, never so thin that either color is lost. */
  share: number
}
export type ActivityGrid = { weeks: (ActivityCell | null)[][]; months: { col: number; month: string }[] }

const THINNEST = 25

/** One row of weeks, Sunday first, with `null` before the first day and after today. */
export function activityGrid(a: Pick<DailyActivity, 'public' | 'private' | 'from' | 'to'>): ActivityGrid {
  const busy = Object.values(allPerDay(a))
    .filter((n) => n > 0)
    .sort((x, y) => x - y)
  const cut = (p: number) => busy[Math.max(0, Math.ceil(p * busy.length) - 1)] ?? 0
  const [low, high] = [cut(1 / 3), cut(2 / 3)]

  const cells: (ActivityCell | null)[] = Array.from({ length: weekdayOf(a.from) }, () => null)
  const months: ActivityGrid['months'] = []
  for (let day = a.from; day <= a.to; day = shiftDay(day, 1)) {
    if (day === a.from || day.endsWith('-01')) months.push({ col: Math.floor(cells.length / 7), month: day.slice(0, 7) })
    const pub = a.public[day] ?? 0
    const priv = a.private[day] ?? 0
    const total = pub + priv
    cells.push({
      day,
      public: pub,
      private: priv,
      level: total === 0 ? 0 : total <= low ? 1 : total <= high ? 2 : 3,
      kind: total === 0 ? 'none' : priv === 0 ? 'public' : pub === 0 ? 'private' : 'both',
      share: total === 0 ? 0 : Math.min(100 - THINNEST, Math.max(THINNEST, Math.round((100 * pub) / total))),
    })
  }
  while (cells.length % 7) cells.push(null)
  return {
    weeks: Array.from({ length: cells.length / 7 }, (_, i) => cells.slice(i * 7, i * 7 + 7)),
    // A month of a few days at the start leaves its name out: the next one's would sit on it.
    months: months.filter((m, i) => i === months.length - 1 || months[i + 1].col - m.col >= 3),
  }
}

const n = (v: number) => v.toLocaleString('en-US')
const plural = (v: number, one: string) => `${n(v)} ${one}${v === 1 ? '' : 's'}`
const dayName = (day: string, month: 'short' | 'long') =>
  new Date(`${day}T12:00:00Z`).toLocaleDateString('en-US', { month, day: 'numeric', timeZone: 'UTC', ...(month === 'long' ? { year: 'numeric' } : {}) })

/** What one of them is called. */
export const unitOf = (counts: DailyActivity['counts']) => (counts === 'commits' ? 'commit' : 'contribution')

/** "128 contributions: 40 public, 88 private", or "No contributions". */
export function dayInWords(day: { public: number; private: number }, counts: DailyActivity['counts']): string {
  const total = day.public + day.private
  if (total === 0) return `No ${unitOf(counts)}s`
  const words = plural(total, unitOf(counts))
  return counts === 'all' ? `${words}: ${n(day.public)} public, ${n(day.private)} private` : `${words} in public repos`
}

/** The chart in two sentences, for screen readers. */
export function activityInWords(a: DailyActivity): string {
  const stats = activityStats(a)
  const unit = unitOf(a.counts)
  const split = a.counts === 'all' ? `: ${n(stats.public)} public and ${n(stats.private)} private` : ' in public repos'
  const busiest = stats.busiest ? ` The busiest day was ${dayName(stats.busiest.day, 'long')}, with ${plural(stats.busiest.count, unit)}.` : ''
  return `${plural(stats.total, unit)} on ${plural(stats.activeDays, 'day')} between ${dayName(a.from, 'long')} and ${dayName(a.to, 'long')}${split}.${busiest}`
}

/** The stat pill's figures, the same numbers as the card, and every one in words for screen readers. */
export function activityFigures(a: DailyActivity, log: LogFigures): { figures: StatFigure[]; spoken: string[] } {
  const stats = activityStats(a)
  const unit = unitOf(a.counts)
  const split = a.counts === 'all'
  const figures: StatFigure[] = [
    {
      id: 'commits',
      name: split ? 'Contributions' : `Public ${unit}s`,
      value: n(stats.total),
      label: `${split ? '' : 'public '}${unit}${stats.total === 1 ? '' : 's'}`,
      aside: `on ${n(stats.activeDays)} of ${n(stats.span)} days`,
    },
    { id: 'streak', name: 'Streak', value: `${n(stats.currentStreak)}-day`, label: 'streak', aside: `best ${plural(stats.longestStreak, 'day')}` },
  ]
  if (stats.busiest) figures.push({ id: 'peak', name: 'Peak day', value: n(stats.busiest.count), label: `on ${dayName(stats.busiest.day, 'short')}`, aside: 'the peak day' })
  if (split) figures.push({ id: 'split', name: 'Public and private', value: n(stats.public), label: 'public', aside: `${n(stats.private)} private` })
  figures.push({ id: 'changes', name: 'Changes shipped', value: n(log.changes), label: `change${log.changes === 1 ? '' : 's'} shipped`, aside: `in ${plural(log.builds, 'build')}` })

  const spoken = [
    `${plural(stats.total, split ? unit : `public ${unit}`)} in the last ${plural(stats.span, 'day')}`,
    ...(split ? [`${n(stats.public)} in public repos and ${n(stats.private)} in private ones`] : []),
    `${plural(stats.activeDays, 'day')} with a ${unit}, of ${n(stats.span)}`,
    `Current streak: ${plural(stats.currentStreak, 'day')}`,
    `Longest streak: ${plural(stats.longestStreak, 'day')}${stats.longestStreakFrom ? `, from ${dayName(stats.longestStreakFrom, 'short')}` : ''}`,
    ...(stats.busiest ? [`Busiest day: ${plural(stats.busiest.count, unit)} on ${dayName(stats.busiest.day, 'short')}`] : []),
    `${plural(log.changes, 'change')} shipped in 12 months, in ${plural(log.builds, 'build')}`,
    `${plural(log.releases, 'release')} in 12 months`,
  ]
  return { figures, spoken }
}
