import ActivityGrid from '@/components/log/ActivityGrid'
import { splitMonths } from '@/lib/commit-heatmap'
import { activityInWords, activityStats, unitOf, type DailyActivity } from '@/lib/contributions'

const FOOTNOTE: Record<DailyActivity['counts'], string> = {
  all: 'Commits, pull requests, issues, reviews and new repos, as GitHub counts them. Brighter is busier.',
  public: 'Commits, pull requests, issues, reviews and new repos in public repos. Private work is not counted. Brighter is busier.',
  commits: 'Commits to the public repos this log follows. Private work is not counted. Brighter is busier.',
}

const n = (v: number) => v.toLocaleString('en-US')

/**
 * Six months of GitHub activity, private and public told apart by color (build log round 5, owner,
 * 2026-12-21). When private work can't be counted the card is public only, and says so. `data-activity-counts`
 * says what was counted and `data-activity-totals` where the daily totals came from (lib/contributions.ts).
 */
export default function ActivityCard({ activity }: { activity: DailyActivity }) {
  const stats = activityStats(activity)
  const split = activity.counts === 'all'
  const unit = unitOf(activity.counts)
  const title = unit === 'commit' ? 'Commits' : 'Contributions'
  return (
    <section
      aria-labelledby="activity-card-heading"
      data-activity-card
      data-activity-counts={activity.counts}
      data-activity-totals={activity.totals}
      className="flex min-w-0 flex-col rounded-2xl border border-white/8 bg-[#0a1526]/70 p-4 sm:p-6"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h2 id="activity-card-heading" className="text-lg font-bold tracking-tight text-slate-50 lg:text-xl">
          {title}, day by day
        </h2>
        <p className="font-mono text-xs text-slate-400" data-activity-total>
          {n(stats.total)} in 6 months
        </p>
      </div>

      <figure className="mt-3">
        <ActivityGrid activity={activity} />
        <figcaption className="sr-only" data-activity-summary>
          {activityInWords(activity)}
        </figcaption>
        <div className="sr-only">
          <table>
            <caption>{title} per month</caption>
            <thead>
              <tr>
                <th scope="col">Month</th>
                <th scope="col">Public</th>
                {split && <th scope="col">Private</th>}
              </tr>
            </thead>
            <tbody>
              {splitMonths(activity).map((m) => (
                <tr key={m.month}>
                  <th scope="row">
                    {new Date(`${m.month}-15T12:00:00Z`).toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' })}
                  </th>
                  <td>{m.public}</td>
                  {split && <td>{m.private}</td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </figure>

      <div className="mt-auto pt-3">
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-[0.8125rem] text-slate-300 sm:gap-x-5 sm:text-sm" data-activity-legend>
          <Key kind="public" total={stats.public} label="public" />
          {split && <Key kind="private" total={stats.private} label="private" />}
          {split && <Key kind="both" label="both" />}
        </ul>
        <p className="mt-1.5 text-xs leading-relaxed text-pretty text-slate-450" data-activity-footnote>
          {FOOTNOTE[activity.counts]}
          {activity.rough ? ' Part of it could not be read just now, so the numbers are a little off.' : ''}
        </p>
      </div>
    </section>
  )
}

function Key({ kind, total, label }: { kind: 'public' | 'private' | 'both'; total?: number; label: string }) {
  return (
    <li className="flex items-center gap-1.5 sm:gap-2" data-legend={kind}>
      <span aria-hidden="true" className="activity-key" data-kind={kind} data-level={3} />
      <span>
        {total !== undefined && <span className="font-semibold tabular-nums text-slate-50">{n(total)} </span>}
        {label}
      </span>
    </li>
  )
}
