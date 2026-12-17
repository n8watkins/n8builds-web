import Link from 'next/link'
import { FiArrowUpRight } from 'react-icons/fi'
import Reveal from '@/components/ui/Reveal'
import LabSubheader from '@/components/sections/LabSubheader'
import LitButton from '@/components/wire/LitButton'
import { ScrollIcon } from '@/components/ui/PartIcons'
import BuildLogMonths, { LogMonthProvider } from '@/components/sections/BuildLogMonths'
import { getLogMonthRows, getLogMonths } from '@/lib/log-months'

// The homepage's compact build log: the newest month of /builds at a glance.
// The build log card (components/build-log/, shared with the portfolio; owner,
// 2026-11-25) with its arrows back to the months before, the month's updates a
// page of three at a time beside it, round the month (BuildLogPages, restored in
// round 9 of 2026-11-09). The release-kit ad that sat beside it moved to /builds
// (2026-12-12; components/sections/ReleaseKitAd.tsx). Rendered on the server from the same hourly-cached GitHub log
// as /builds (lib/build-log.ts), so the page stays static; only the pages' and
// the figures' timers run in the browser. The page carries the first month's
// rows only: an earlier month's are fetched when the visitor heads back to it
// (2026-12-01; BuildLogMonths). If the log can't be read at all, the strip is
// left out; it never breaks the page.
//
// It sits right under "What I'm working on" (2026-11-08), in its own green wash.
// It reads as a log (mono dates, build icons), not an ad.

export default async function BuildLogStrip({ lively = false }: { /** The preview's button, which lifts off a lit edge (owner, 2026-12-16). */ lively?: boolean }) {
  // The card's months (small), and only the first month's rows: an earlier month's load when
  // the visitor goes back to it (lib/log-months.ts, /api/build-log/[month]).
  const months = await getLogMonths()
  const firstRows = months ? await getLogMonthRows(months[0].id) : null
  if (!months || !firstRows) return null

  return (
    // A full-bleed band under "What I'm working on" (owner, 2026-11-08) in its own green
    // wash (`.lab-accent-buildlog` in app/globals.css), close under it with no hairline
    // (round 3: the gap read as a big break); owned here so that a missing log leaves no
    // empty band behind.
    <LogMonthProvider>
      <section
        id="build-log"
        aria-labelledby="build-log-heading"
        className="lab-accent-buildlog lab-part-wash relative z-10 pt-2 pb-12 md:pt-4 tight:pb-4"
      >
        <div className="mx-auto max-w-site px-5 sm:px-8">
          <Reveal>
            <div className="flex flex-wrap items-end justify-between gap-x-6 tight:flex-nowrap tight:items-center tight:gap-x-3">
              {/* "Build log" is the heading; the month is named once, on the card (round 4 of 2026-11-08). */}
              <LabSubheader id="build-log-heading" title="Build log" icon={<ScrollIcon />} />
              {lively ? (
                <LitButton href="/builds" className="mb-8 -mt-3 sm:mt-0">
                  See the full build log
                </LitButton>
              ) : (
              <Link
                href="/builds"
                className="group mb-8 -mt-3 flex items-center gap-2 rounded-xl border border-white/12 bg-white/4 px-4 py-2 text-sm font-semibold text-slate-300 transition-all duration-200 hover:border-cyan-400/40 hover:bg-white/8 hover:text-cyan-200 sm:mt-0 tight:mt-0 tight:mb-3 tight:gap-1 tight:rounded-lg tight:px-2.5 tight:py-1.5 tight:text-xs"
              >
                See the full build log
                <FiArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </Link>
              )}
            </div>

            {/* Month card | its updates, side by side from 768px, across the full width. */}
            <BuildLogMonths months={months} firstRows={firstRows} />
          </Reveal>
        </div>
      </section>
    </LogMonthProvider>
  )
}
