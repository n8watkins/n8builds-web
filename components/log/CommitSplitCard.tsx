import CommitSplitGrid from '@/components/log/CommitSplitGrid'
import { countsPrivate, splitMonths, splitStats, summarizeSplit, type CommitScope, type SplitActivity } from '@/lib/commit-heatmap'

/** What was counted, said plainly for each reading (`CommitScope`). */
const FOOTNOTE: Record<CommitScope, string> = {
  all: 'Every commit GitHub credits to me on a main branch, by Los Angeles day. Private work is a count and nothing more.',
  partial: 'Commits GitHub credits to me on a main branch, by Los Angeles day. Some private work is not counted, so the real number is higher.',
  public: 'Commits GitHub credits to me on the main branch of public repos, by Los Angeles day. Private work is not counted.',
  followed: 'My commits to the main branch of the public repos this log follows, merges left out, by Los Angeles day. Private work is not counted.',
}

const n = (v: number) => v.toLocaleString('en-US')

/**
 * "Commits, day by day" with private and public work told apart (round 4, owner, 2026-12-21). Numbers only:
 * nothing here can name a private repo (lib/commit-heatmap.ts). When only public commits could be counted,
 * the card says so and drops the private half. `data-commit-scope` says which it was.
 */
export default function CommitSplitCard({ activity }: { activity: SplitActivity }) {
  const stats = splitStats(activity)
  const split = countsPrivate(activity.scope)
  return (
    <section
      aria-labelledby="commit-card-heading"
      data-commit-activity
      data-commit-scope={activity.scope}
      className="flex min-w-0 flex-col rounded-2xl border border-white/8 bg-[#0a1526]/70 p-4 sm:p-6"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h2 id="commit-card-heading" className="text-lg font-bold tracking-tight text-slate-50 lg:text-xl">
          Commits, day by day
        </h2>
        <p className="font-mono text-xs text-slate-400" data-commit-total>
          {n(stats.total)} {split ? '' : 'public '}in {n(stats.span)} days
        </p>
      </div>

      {/* The legend carries the totals: each group's four steps, then its number. */}
      <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-[0.8125rem] text-slate-300 sm:gap-x-6 sm:text-sm" data-heatmap-legend>
        <Key group="public" total={stats.public} />
        {split && <Key group="private" total={stats.private} />}
      </ul>

      <figure className="mt-4">
        <CommitSplitGrid activity={activity} />
        <figcaption className="sr-only" data-commit-summary>
          {summarizeSplit(stats, activity)}
        </figcaption>
        <div className="sr-only">
          <table>
            <caption>Commits per month</caption>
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
      <p className="mt-auto pt-4 text-xs leading-relaxed text-slate-450" data-commit-footnote>
        {FOOTNOTE[activity.scope]}
        {activity.low && activity.scope !== 'partial' ? ' Part of it could not be read just now, so the counts are a little low.' : ''}
      </p>
    </section>
  )
}

/** A group's four steps, fewer to more, drawn as its days are, and its total. */
function Key({ group, total }: { group: 'public' | 'private'; total: number }) {
  return (
    <li className="flex items-center gap-1.5 sm:gap-2" data-legend={group}>
      <span aria-hidden="true" className="flex gap-[3px]">
        {[1, 2, 3, 4].map((level) => (
          <span key={level} className={`commitsplit-key ${level === 1 ? 'max-sm:hidden' : ''}`} {...{ [`data-${group}`]: level }}>
            {group === 'public' && <i />}
          </span>
        ))}
      </span>
      <span>
        <span className="font-semibold tabular-nums text-slate-50">{n(total)}</span> {group}
      </span>
    </li>
  )
}
