import CommitHeatmap from '@/components/log/CommitHeatmap'
import { CommitMonthTable } from '@/components/log/CommitActivityPanel'
import { commitStats, heatGrid, monthTotals, summarize, type CommitActivity } from '@/lib/commit-heatmap'

/**
 * The commit heatmap as a card, beside the build log card on the compact log (owner, 2026-12-17:
 * the bar chart and the heatmap "side by side", 50/50, stacked on phones). The figures that were
 * tiles above it are in the flap pill under the page's heading (FlapBoard). `sample` labels the
 * recorded copy, shown when GitHub cannot be read.
 */
export default function CommitHeatmapCard({ activity, sample = false }: { activity: CommitActivity; sample?: boolean }) {
  const stats = commitStats(activity)
  const grid = heatGrid(activity)
  const summary = summarize(stats, activity)
  return (
    <section
      aria-labelledby="commit-card-heading"
      data-commit-activity
      className="flex min-w-0 flex-col rounded-2xl border border-white/8 bg-[#0a1526]/70 p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h2 id="commit-card-heading" className="text-lg font-bold tracking-tight text-slate-50">
          Commits, day by day
        </h2>
        <p className="font-mono text-xs text-slate-400" data-commit-total>
          {stats.total.toLocaleString('en-US')} in {stats.span.toLocaleString('en-US')} days
        </p>
      </div>
      {sample && (
        <p className="mt-2 text-xs text-amber-100" data-heatmap-sample>
          Sample data: GitHub could not be read just now, so this is the recorded copy.
        </p>
      )}
      {!sample && !!activity.unread && (
        <p className="mt-2 text-xs text-amber-100" data-heatmap-partial>
          {activity.unread} followed {activity.unread === 1 ? 'repo' : 'repos'} could not be read just now, so the counts are a little low.
        </p>
      )}
      <figure className="mt-4 flex flex-1 flex-col justify-center">
        <CommitHeatmap weeks={grid.weeks} thresholds={grid.thresholds} minScale={0.62} />
        <figcaption className="sr-only" data-commit-summary>
          {summary}
        </figcaption>
        <CommitMonthTable months={monthTotals(activity)} />
      </figure>
      <p className="mt-3 text-xs leading-relaxed text-slate-450">
        My commits to the main branch of the public repos this log follows, merges left out, in Los Angeles days.
      </p>
    </section>
  )
}
