import Image from 'next/image'
import Link from '@/components/ui/IntentLink'
import { FiArrowRight, FiPackage } from 'react-icons/fi'
import { FaWindows } from 'react-icons/fa6'
import AppsCarousel from '@/components/builds/AppsCarousel'
import { builds, isWindowsOnly, type Build } from '@/data/builds'
import { BUILD_ICONS } from '@/lib/build-meta'

/**
 * "Apps I've built" at the foot of /builds (owner, 2026-12-23: "should not just
 * be desktop apps but should be a carousel going through all my applications ...
 * a list of 3 as we move through them"). Every build in data/builds.tsx but the
 * websites, three at a time (AppsCarousel).
 */

/** The most recognizable first; a build not named here follows, in data order. */
const ORDER = [
  'scribe',
  'pulse',
  'traybay',
  'openping',
  'solara',
  'n8games',
  'voicedock',
  'tubevault',
  'tldw',
  'release-kit',
  'portfolio-rank',
  'chrome-extension-kit',
]

const rank = (b: Build) => (ORDER.indexOf(b.slug) + 1 || ORDER.length + 1) - 1

export const appsBuilt = () => builds.filter((b) => b.category !== 'Website').sort((a, b) => rank(a) - rank(b))

function AppCard({ app }: { app: Build }) {
  const icon = BUILD_ICONS[app.slug]
  return (
    <div className="relative flex h-full flex-col rounded-2xl border border-white/8 bg-white/2 p-5 transition-colors hover:border-cyan-400/45 hover:bg-white/5">
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-darkBlue ring-1 ring-white/10">
          {icon ? (
            <Image src={icon} alt="" width={28} height={28} unoptimized={icon.endsWith('.svg')} className="h-7 w-7 rounded-lg" />
          ) : (
            <FiPackage aria-hidden="true" className="h-5 w-5 text-cyan-300" />
          )}
        </span>
        <div className="min-w-0">
          <h3 className="text-lg leading-tight font-bold text-slate-50">
            <Link
              href={`/builds/${app.slug}`}
              className="after:absolute after:inset-0 after:rounded-2xl after:content-[''] focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-cyan-400/70 focus-visible:after:ring-inset"
            >
              {app.name}
            </Link>
          </h3>
          <p className="mt-0.5 text-xs text-slate-400" data-app-category>
            {app.category}
          </p>
        </div>
      </div>
      <p className="mt-3 text-[0.95rem] leading-snug text-slate-300">{app.tagline}</p>
      <div className="mt-auto pt-4">
        <p className="flex items-center justify-between gap-3 border-t border-white/6 pt-3 text-xs text-slate-400">
          <span className="flex items-center gap-1 font-mono">
            Full story
            <FiArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="sr-only"> of {app.name}</span>
          </span>
          {app.availableOn && isWindowsOnly(app.availableOn) && (
            <span className="flex items-center gap-1.5 text-slate-300" data-windows-only>
              <FaWindows aria-hidden="true" className="h-3 w-3" />
              Windows only
            </span>
          )}
        </p>
      </div>
    </div>
  )
}

export default function AppsBuilt() {
  const apps = appsBuilt()
  return (
    // The anchor keeps its first name, so old links and the build pages' "Back to" links still land.
    <section id="desktop-builds" className="mt-12 scroll-mt-24 md:mt-14" aria-labelledby="apps-built-heading" data-apps-built>
      <h2 id="apps-built-heading" className="text-2xl font-bold tracking-tight">
        Apps{' '}
        <span className="bg-linear-to-r from-cyan-400 to-blue-500 bg-clip-text text-transparent">I&apos;ve built</span>
      </h2>
      <p className="mt-2 max-w-[640px] text-sm text-muted-blue">
        Desktop apps, web apps, extensions and tools. Each opens its story.
      </p>
      <AppsCarousel label="Apps I've built" ids={apps.map((a) => a.slug)}>
        {apps.map((app) => (
          <AppCard key={app.slug} app={app} />
        ))}
      </AppsCarousel>
    </section>
  )
}
