import { FiGithub } from 'react-icons/fi'
import Navbar from '@/components/layout/Navbar'
import DesktopBuilds from '@/components/builds/DesktopBuilds'
import ActivityCard from '@/components/log/ActivityCard'
import BuildLogOverview from '@/components/log/BuildLogOverview'
import { LogDayFocusProvider } from '@/components/log/LogDayFocus'
import LogList from '@/components/log/LogList'
import StatPill from '@/components/log/StatPill'
import ReleaseKitAd from '@/components/sections/ReleaseKitAd'
import FadeIn from '@/components/ui/FadeIn'
import Reveal from '@/components/ui/Reveal'
import { builds } from '@/data/builds'
import { getActivity, monthLabel, type BuildLog } from '@/lib/build-log'
import { BUILD_ICONS, logKind } from '@/lib/build-meta'
import { activityFigures, followedCommits } from '@/lib/contributions'
import { toCardMonths } from '@/lib/log-card-months'
import { getLogMonths } from '@/lib/log-months'
import { releasesIn, weight } from '@/lib/log-stats'

/**
 * The build log page (owner, 2026-12-22: "yes, put the homepage videos and new build log live"): the
 * figures in one pill, the changes per day beside six months of public and private activity, the latest
 * activity as one searchable list, then the desktop apps and the release-kit card. /builds, and
 * /preview/build-log-5, where he approved it.
 *
 * It fades in on load, a step at a time (owner, round 3 of 2026-11-08: "the build log should have
 * animations on load"): CSS only, so nothing waits on JavaScript, and reduced motion shows it all at
 * once. Below the fold the sections fade up as they scroll in.
 */
export default async function BuildLogView({
  log,
  sample = false,
}: {
  log: BuildLog
  /** The preview's recorded copy, labeled, when GitHub can't be read. Never on /builds. */
  sample?: boolean
}) {
  const [months, activity] = await Promise.all([
    // This month (or a quiet month's last 30 days), then back through the year. Null (no card) if it can't load.
    sample ? null : getLogMonths(),
    // The recorded copy's made-up private counts are never shown.
    log.commits ? (sample ? followedCommits(log.commits) : getActivity(log.commits)) : null,
  ])
  // How many of the list's entries fall on each day, so the card offers a day only when it has some.
  const entriesOn: Record<string, number> = {}
  for (const e of log.entries) entriesOn[e.day] = (entriesOn[e.day] ?? 0) + 1
  // The year in the card's own unit, changes. Counted, so an unlisted project's work is in the
  // figures without being named (lib/build-log.ts).
  const recent = log.counted.filter((e) => !log.recentFrom || e.month >= log.recentFrom)
  const pill =
    activity &&
    activityFigures(activity, {
      builds: log.activity.length,
      changes: recent.reduce((n, e) => n + weight(e), 0),
      releases: recent.reduce((n, e) => n + releasesIn(e), 0),
    })

  return (
    <>
      <Navbar />
      {/* data-tight: the shared parts' tighter phone layout (app/globals.css), footer included. */}
      <main id="main-content" tabIndex={-1} data-tight className="relative min-h-screen bg-darkBlue text-slate-100 focus:outline-none">
        <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute left-[-10%] top-0 h-128 w-lg scale-[1.6] bg-radial from-cyan-500/6 to-transparent to-70%" />
        </div>
        <div className="relative mx-auto max-w-site px-5 pb-20 pt-28 sm:px-8 md:pt-36">
          <LogDayFocusProvider entriesOn={entriesOn}>
            <header>
              <FadeIn as="p" className="font-mono text-[0.7rem] font-bold uppercase tracking-[0.22em] text-cyan-400">
                Shipping, from GitHub
              </FadeIn>
              <FadeIn as="h1" delay={0.06} className="mt-3 text-[2.6rem] font-extrabold leading-[1.03] tracking-tight text-slate-50 sm:text-6xl/none">
                <span className="bg-linear-to-r from-cyan-400 to-blue-500 bg-clip-text text-transparent">The build log</span>
              </FadeIn>
              <FadeIn as="p" delay={0.12} className="mt-4 max-w-[640px] text-base leading-relaxed text-muted-blue sm:text-lg/7">
                What shipped across every build, pulled from GitHub releases and commits a few times a day, plus the
                occasional note from me.
              </FadeIn>
              {/* release-kit makes the releases; this log shows them. Separate projects, linked. */}
              <FadeIn as="p" delay={0.16} className="mt-3 max-w-[640px] text-sm text-slate-450">
                Releases follow{' '}
                <a
                  href="https://github.com/n8watkins/release-kit"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-slate-300 underline decoration-white/20 underline-offset-4 hover:text-cyan-200"
                >
                  {/* GitHub's mark: that is where it goes (round 4 of 2026-11-08). */}
                  <FiGithub className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  release-kit
                  <span className="sr-only"> on GitHub (opens in a new tab)</span>
                </a>
                , my release standard, as each project adopts it.
              </FadeIn>
              {pill && (
                <FadeIn delay={0.22}>
                  <StatPill figures={pill.figures} spoken={pill.spoken} look="ring" />
                </FadeIn>
              )}
              {sample && (
                <p className="mt-3 text-sm text-amber-100" data-heatmap-sample>
                  Sample data: GitHub could not be read just now, so this is the recorded copy.
                </p>
              )}
            </header>

            {/* The two charts, half and half from 1024px, stacked below it. A day picked on the first is
                shown in the list (BuildLogOverview, LogDayFocus). */}
            <FadeIn delay={0.3} className="mt-8 grid gap-4 md:mt-10 lg:grid-cols-2" data-log-charts>
              {months && (
                <section
                  aria-label="Changes per day"
                  className="log-chart-short flex min-w-0 flex-col overflow-hidden rounded-2xl border border-white/8 bg-[#0a1526]/70 [-webkit-tap-highlight-color:transparent]"
                  data-log-overview
                >
                  <BuildLogOverview months={toCardMonths(months)} size="compact" />
                </section>
              )}
              {activity && <ActivityCard activity={activity} />}
            </FadeIn>

            <section id="activity" className="mt-12 scroll-mt-6 md:mt-14" aria-labelledby="activity-heading">
              <Reveal>
                <h2 id="activity-heading" className="text-2xl font-bold tracking-tight">
                  Latest{' '}
                  <span className="bg-linear-to-r from-cyan-400 to-blue-500 bg-clip-text text-transparent">activity</span>
                </h2>
                {/* Never a cut month passed off as whole (2026-11-26): said once, plainly. */}
                {log.incompleteBefore && (
                  <p className="mt-2 text-sm text-amber-200/90" data-history-incomplete>
                    History incomplete before {monthLabel(log.incompleteBefore.slice(0, 7))}: one of the builds had more commits
                    than the log reads, so earlier months may be missing work.
                  </p>
                )}
                <LogList
                  entries={log.entries}
                  builds={log.activity.map((b) => ({
                    slug: b.slug,
                    name: b.name,
                    href: b.href,
                    kind: logKind(builds.find((x) => x.slug === b.slug) ?? b),
                    icon: BUILD_ICONS[b.slug],
                  }))}
                  months={log.months}
                  wide
                />
              </Reveal>
            </section>
          </LogDayFocusProvider>

          <DesktopBuilds />

          <Reveal className="mt-12 overflow-hidden rounded-2xl border border-white/8 bg-[#0a1526]/70">
            <ReleaseKitAd />
          </Reveal>
        </div>
      </main>
    </>
  )
}
