import type { Metadata } from 'next'
import { FiGithub } from 'react-icons/fi'
import Navbar from '@/components/layout/Navbar'
import ActivityCard from '@/components/log/ActivityCard'
import BuildLogOverview from '@/components/log/BuildLogOverview'
import LogList from '@/components/log/LogList'
import { LogDayFocusProvider } from '@/components/log/LogDayFocus'
import StatPill from '@/components/log/StatPill'
import ReleaseKitAd from '@/components/sections/ReleaseKitAd'
import DesktopBuilds from '@/components/builds/DesktopBuilds'
import { builds } from '@/data/builds'
import { getActivity, getBuildLog, getBuildLogSample, monthLabel } from '@/lib/build-log'
import { BUILD_ICONS, logKind } from '@/lib/build-meta'
import { activityFigures, followedCommits } from '@/lib/contributions'
import { getLogMonths } from '@/lib/log-months'
import { toCardMonths } from '@/lib/log-card-months'
import { releasesIn, weight } from '@/lib/log-stats'

// The build log, round 5 (owner, 2026-12-21, on round 4 at /preview/build-log-4): private and public activity
// told apart by color, six months instead of a year, and two shorter cards of one height. The stat pill is
// round 4's ring, the latest activity as wide as it was there. /builds and the earlier rounds are unchanged.
// Unlisted: no link leads here and search engines skip it.
export const metadata: Metadata = {
  title: 'Build log preview | n8builds',
  robots: { index: false, follow: false },
}

export const revalidate = 21600

export default async function Page() {
  const live = await getBuildLog().then(
    (log) => log,
    () => null,
  )
  const sample = !live
  const log = live ?? (await getBuildLogSample())
  const months = sample ? null : await getLogMonths()
  const entriesOn: Record<string, number> = {}
  for (const e of log.entries) entriesOn[e.day] = (entriesOn[e.day] ?? 0) + 1

  // The live page's three figures (app/builds/page.tsx), in the pill with the activity figures.
  const recent = log.counted.filter((e) => !log.recentFrom || e.month >= log.recentFrom)
  const figures = {
    builds: log.activity.length,
    changes: recent.reduce((n, e) => n + weight(e), 0),
    releases: recent.reduce((n, e) => n + releasesIn(e), 0),
  }
  // The recorded copy stands in for a log that can't be read, but its made-up private counts never do.
  const activity = log.commits && (sample ? followedCommits(log.commits) : await getActivity(log.commits))
  const pill = activity && activityFigures(activity, figures)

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
              <p className="font-mono text-[0.7rem] font-bold uppercase tracking-[0.22em] text-cyan-400">Shipping, from GitHub</p>
              <h1 className="mt-3 text-[2.6rem] font-extrabold leading-[1.03] tracking-tight text-slate-50 sm:text-6xl/none">
                <span className="bg-linear-to-r from-cyan-400 to-blue-500 bg-clip-text text-transparent">The build log</span>
              </h1>
              <p className="mt-4 max-w-[640px] text-base leading-relaxed text-muted-blue sm:text-lg/7">
                What shipped across every build, pulled from GitHub releases and commits a few times a day, plus the
                occasional note from me.
              </p>
              <p className="mt-3 max-w-[640px] text-sm text-slate-450">
                Releases follow{' '}
                <a
                  href="https://github.com/n8watkins/release-kit"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-slate-300 underline decoration-white/20 underline-offset-4 hover:text-cyan-200"
                >
                  <FiGithub className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  release-kit
                  <span className="sr-only"> on GitHub (opens in a new tab)</span>
                </a>
                , my release standard, as each project adopts it.
              </p>
              {pill && <StatPill figures={pill.figures} spoken={pill.spoken} look="ring" />}
              {sample && (
                <p className="mt-3 text-sm text-amber-100" data-heatmap-sample>
                  Sample data: GitHub could not be read just now, so this is the recorded copy.
                </p>
              )}
            </header>

            {/* The two charts, half and half from 1024px, stacked below it. */}
            <div className="mt-8 grid gap-4 md:mt-10 lg:grid-cols-2" data-log-charts>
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
            </div>

            <section id="activity" className="mt-12 scroll-mt-6 md:mt-14" aria-labelledby="activity-heading">
              <h2 id="activity-heading" className="text-2xl font-bold tracking-tight">
                Latest{' '}
                <span className="bg-linear-to-r from-cyan-400 to-blue-500 bg-clip-text text-transparent">activity</span>
              </h2>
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
            </section>
          </LogDayFocusProvider>

          <DesktopBuilds />

          <div className="mt-12 overflow-hidden rounded-2xl border border-white/8 bg-[#0a1526]/70">
            <ReleaseKitAd />
          </div>
        </div>
      </main>
    </>
  )
}
