import type { Metadata } from 'next'
import Navbar from '@/components/layout/Navbar'
import BuildIndex from '@/components/log/BuildIndex'
import LogFeed from '@/components/log/LogFeed'
import BuildLogOverview from '@/components/log/BuildLogOverview'
import CommitActivityPanel from '@/components/log/CommitActivityPanel'
import { LogDayFocusProvider } from '@/components/log/LogDayFocus'
import { getLogMonths } from '@/lib/log-months'
import { builds } from '@/data/builds'
import { getBuildLog, getBuildLogSample } from '@/lib/build-log'
import { BUILD_ICONS, logKind } from '@/lib/build-meta'
import { toCardMonths } from '@/lib/log-card-months'

// The build log with a commit heatmap and a few GitHub figures added (owner, 2026-12-17: "I want to
// see some other GitHub stats like commits, like a heatmap, on the build log"). Same data, cache
// and rate-limit handling as /builds (lib/build-log.ts); when GitHub cannot be read it shows the
// recorded copy, labeled. Unlisted: no link leads here and search engines are told to skip it.
export const metadata: Metadata = {
  title: 'Build log stats preview | n8builds',
  robots: { index: false, follow: false },
}

export const revalidate = 21600

export default async function BuildLogStatsPreview() {
  const live = await getBuildLog().then(
    (log) => log,
    () => null,
  )
  const sample = !live
  const log = live ?? (await getBuildLogSample())
  const months = sample ? null : await getLogMonths()
  const entriesOn: Record<string, number> = {}
  for (const e of log.entries) entriesOn[e.day] = (entriesOn[e.day] ?? 0) + 1

  return (
    <>
      <Navbar />
      <main id="main-content" tabIndex={-1} className="relative min-h-screen bg-darkBlue text-slate-100 focus:outline-none">
        <div className="relative mx-auto max-w-site px-5 pb-24 pt-28 sm:px-8 md:pt-36">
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
            </header>

            {log.commits && <CommitActivityPanel activity={log.commits} sample={sample} />}

            {months && (
              <section
                aria-label="Changes per day"
                className="mt-10 overflow-hidden rounded-2xl border border-white/8 bg-[#0a1526]/70 [-webkit-tap-highlight-color:transparent] md:mt-12"
                data-log-overview
              >
                <BuildLogOverview months={toCardMonths(months)} />
              </section>
            )}

            <section className="mt-12 md:mt-14" aria-labelledby="builds-heading">
              <h2 id="builds-heading" className="text-2xl font-bold tracking-tight">
                Builds{' '}
                <span className="bg-linear-to-r from-cyan-400 to-blue-500 bg-clip-text text-transparent">by latest activity</span>
              </h2>
              <BuildIndex activity={log.activity} />
            </section>

            <section id="activity" className="mt-20 max-w-3xl scroll-mt-6" aria-labelledby="activity-heading">
              <h2 id="activity-heading" className="text-2xl font-bold tracking-tight">
                Activity{' '}
                <span className="bg-linear-to-r from-cyan-400 to-blue-500 bg-clip-text text-transparent">by month</span>
              </h2>
              <LogFeed
                entries={log.entries}
                builds={log.activity.map((b) => ({
                  slug: b.slug,
                  name: b.name,
                  href: b.href,
                  kind: logKind(builds.find((x) => x.slug === b.slug) ?? b),
                  icon: BUILD_ICONS[b.slug],
                }))}
                months={log.months}
              />
            </section>
          </LogDayFocusProvider>
        </div>
      </main>
    </>
  )
}
