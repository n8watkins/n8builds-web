import CommitHeatmap from '@/components/log/CommitHeatmap'
import { commitStats, heatGrid, monthTotals, summarize, type CommitActivity } from '@/lib/commit-heatmap'

const monthName = (month: string) =>
  new Date(`${month}-01T12:00:00Z`).toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' })
const shortDay = (day: string) =>
  new Date(`${day}T12:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })
const n = (v: number) => v.toLocaleString('en-US')

/** The heatmap's text version: commits and active days per month, for screen readers. */
export function CommitMonthTable({ months }: { months: ReturnType<typeof monthTotals> }) {
  return (
    <div className="sr-only">
      <table>
        <caption>Commits per month</caption>
        <thead>
          <tr>
            <th scope="col">Month</th>
            <th scope="col">Commits</th>
            <th scope="col">Days with a commit</th>
          </tr>
        </thead>
        <tbody>
          {months.map((m) => (
            <tr key={m.month}>
              <th scope="row">{monthName(m.month)}</th>
              <td>{m.commits}</td>
              <td>{m.days}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/**
 * The build log's commit heatmap and the figures beside it (owner, 2026-12-17: "I want to see some
 * other GitHub stats like commits, like a heatmap, on the build log"). Numbers only: no repo is named.
 * `sample` labels data that is the recorded fixture, not a live read of GitHub.
 */
export default function CommitActivityPanel({ activity, sample = false }: { activity: CommitActivity; sample?: boolean }) {
  const stats = commitStats(activity)
  const grid = heatGrid(activity)
  const months = monthTotals(activity)
  const summary = summarize(stats, activity)

  const tiles: { label: string; value: string; note?: string }[] = [
    { label: 'Commits', value: n(stats.total), note: `in ${n(stats.span)} days` },
    { label: 'Days with a commit', value: n(stats.activeDays), note: `of ${n(stats.span)}` },
    { label: 'Current streak', value: `${n(stats.currentStreak)} ${stats.currentStreak === 1 ? 'day' : 'days'}` },
    {
      label: 'Longest streak',
      value: `${n(stats.longestStreak)} ${stats.longestStreak === 1 ? 'day' : 'days'}`,
      note: stats.longestStreakFrom ? `from ${shortDay(stats.longestStreakFrom)}` : undefined,
    },
    {
      label: 'Busiest day',
      value: stats.busiest ? n(stats.busiest.count) : 'None yet',
      note: stats.busiest ? `commits on ${shortDay(stats.busiest.day)}` : undefined,
    },
    { label: 'Public repos active', value: n(stats.repos) },
  ]

  return (
    <section aria-labelledby="commit-activity-heading" data-commit-activity className="mt-10 md:mt-12">
      <h2 id="commit-activity-heading" className="text-2xl font-bold tracking-tight">
        Commits{' '}
        <span className="bg-linear-to-r from-cyan-400 to-blue-500 bg-clip-text text-transparent">day by day</span>
      </h2>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-blue" data-commit-summary>
        {summary}
      </p>

      {sample && (
        <p className="mt-3 inline-block rounded-lg border border-amber-300/30 bg-amber-300/8 px-3 py-1.5 text-sm text-amber-100" data-heatmap-sample>
          Sample data: GitHub could not be read just now, so this shows the log&apos;s recorded copy, not today.
        </p>
      )}
      {!sample && !!activity.unread && (
        <p className="mt-3 inline-block rounded-lg border border-amber-300/30 bg-amber-300/8 px-3 py-1.5 text-sm text-amber-100" data-heatmap-partial>
          {activity.unread} followed {activity.unread === 1 ? 'repo' : 'repos'} could not be read just now, so the counts
          are a little low.
        </p>
      )}

      <dl className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6" data-commit-tiles>
        {tiles.map((t) => (
          <div key={t.label} className="min-w-0 rounded-2xl border border-white/8 bg-linear-to-br from-emerald-500/[0.07] to-cyan-600/[0.03] px-3.5 py-3">
            <dt className="text-xs leading-snug text-muted-blue">{t.label}</dt>
            <dd className="mt-1 text-xl font-bold tabular-nums text-slate-50 sm:text-2xl">{t.value}</dd>
            {t.note && <dd className="mt-0.5 text-xs text-slate-400">{t.note}</dd>}
          </div>
        ))}
      </dl>

      <figure className="mt-3 rounded-2xl border border-white/8 bg-[#0a1526]/70 p-3.5 sm:p-5">
        <CommitHeatmap weeks={grid.weeks} thresholds={grid.thresholds} />
        <figcaption className="sr-only">{summary}</figcaption>
        <CommitMonthTable months={months} />
      </figure>
      <p className="mt-2 text-xs text-slate-400">
        My commits to the main branch of the public repos this log follows, merge commits left out. Days are Los
        Angeles days.
      </p>
    </section>
  )
}
