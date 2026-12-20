import Image from 'next/image'
import Link from 'next/link'
import { FiArrowUpRight, FiPlay } from 'react-icons/fi'
import { ProjectTour, type ProjectTourVideo } from '@/components/sections/FeaturedProjectIslands'
import { FaApple, FaLinux, FaWindows } from 'react-icons/fa6'
import type { IconType } from 'react-icons'
import { builds, isWindowsOnly, type Build, type OsSupport } from '@/data/builds'
import { BUILD_ICONS } from '@/lib/build-meta'

/**
 * "Desktop apps I've built" on /builds (owner, 2026-11-29 as "Desktop builds";
 * renamed 2026-12-02): the desktop apps together, each with what runs on
 * Windows, macOS and Linux today, so a visitor sees at a glance which of them
 * is for their system. Driven by `availableOn` in data/builds.tsx, the same
 * data as the table on each app's page. The same card shows Pulse and Traybay
 * under Scribe's row in "Apps and tools I've built" (/loadout and the homepage).
 */
const OSES: { key: 'windows' | 'mac' | 'linux'; name: string; icon: IconType }[] = [
  { key: 'windows', name: 'Windows', icon: FaWindows },
  { key: 'mac', name: 'macOS', icon: FaApple },
  { key: 'linux', name: 'Linux', icon: FaLinux },
]

/**
 * A desktop app's clip of itself at work, recorded from its real window (demo-kit), the
 * way Scribe's tour shows Scribe. An app without one shows its demo's still instead.
 */
const APP_TOURS: Record<string, ProjectTourVideo> = {
  // Each is Pulse's and Traybay's own web demo pack (demos.n8builds.dev) played scene by scene with the
  // feature list, recorded offline with demo-kit (storyboards/pulse.ts, traybay.ts): 1280x800, about 29 s,
  // like Scribe's tour, and silent. The card shows it whole (16:10), or its middle 2:1 on the tight phone page.
  pulse: {
    webm: '/builds/pulse/tour.webm',
    mp4: '/builds/pulse/tour.mp4',
    poster: '/builds/pulse/tour-poster.webp',
    alt: "A tour of Pulse's tray panel, recorded as it plays on sample data: the live tiles, a tile's history, the WSL card, the alerts on the title row, pinned drives, the update and the compact view, each beside its feature in a list",
  },
  traybay: {
    webm: '/builds/traybay/tour.webm',
    mp4: '/builds/traybay/tour.mp4',
    poster: '/builds/traybay/tour-poster.webp',
    alt: "A tour of Traybay's hub, recorded as it plays on sample data: the hub of local apps, one app's memory and CPU, its status details and resource history, a memory warning, an app that failed and an update, each beside its feature in a list",
  },
}

const status = (support: OsSupport) => (support.works ? 'text-emerald-300' : 'text-slate-400')

/** The desktop apps, in data/builds.tsx's order (Scribe, Pulse, Traybay). */
export const desktopApps = () => builds.filter((b) => b.category === 'Desktop app' && b.availableOn)

/**
 * One desktop app: its icon and name (the link to its page, covering the
 * card), its tagline, and a row per system saying whether it runs there.
 * `heading` is the name's level: h3 on /builds, lower inside a page's part.
 */
export function DesktopAppCard({
  app,
  heading: Heading = 'h3',
  tight = false,
  tours = false,
}: {
  app: Build
  heading?: 'h3' | 'h4' | 'h5'
  /**
   * The tight phone page (owner, 2026-12-17: Pulse and Traybay get what Scribe has): the app at
   * work above its name, and "Try it out", its live demo on its page, under its tagline. Shown
   * under 640px only (`tight:`), so wider screens keep the card as it is.
   */
  tight?: boolean
  /**
   * The app at work above its name at every width, the way Scribe's row shows Scribe (owner,
   * 2026-12-20: "put pulse and traybay videos on the homepage", previewed at /preview/app-tours):
   * its full 16:10 clip, cropped to 2:1 on the tight phone page.
   */
  tours?: boolean
}) {
  const icon = BUILD_ICONS[app.slug]
  const tour = tight || tours ? APP_TOURS[app.slug] : undefined
  // In the page's dark look where the app has one (Pulse's demo still is its light panel).
  const still = tight && !tour ? (app.images.find((i) => i.src.endsWith('-dark.webp') && i.src.includes('panel')) ?? app.demo?.still) : undefined
  return (
    <li
      data-desktop-build={app.slug}
      className="relative flex flex-col rounded-2xl border border-white/8 bg-white/2 p-5 transition-colors hover:border-cyan-400/45 hover:bg-white/5 tight:p-3.5"
    >
      {tour && (
        // Above the card's link, so its pause button takes its own taps.
        <div className={`relative z-10 ${tours ? 'mb-4 block' : 'hidden'} tight:mb-2.5 tight:block`} data-app-tour={app.slug}>
          <ProjectTour
            title={app.name}
            tour={tour}
            className="w-full"
            frameClassName="rounded-xl border border-white/8"
            aspect={tours ? 'aspect-16/10 tight:aspect-[2/1]' : 'aspect-[2/1]'}
            sizes={tours ? '(min-width: 1152px) 560px, (min-width: 640px) 50vw, 90vw' : '90vw'}
          />
        </div>
      )}
      {still && (
        <div className="relative mb-2.5 hidden aspect-[2/1] overflow-hidden rounded-xl border border-white/8 bg-[#0a1428] tight:block" data-app-still={app.slug}>
          <Image src={still.src} alt={still.alt} fill sizes="90vw" className="object-cover object-top" />
        </div>
      )}
      {/* `tight:` classes: the tight phone home page's (/preview/tight, app/globals.css); elsewhere they do nothing. */}
      <Heading className="flex items-center gap-3 text-lg font-bold leading-tight text-slate-50 tight:gap-2.5">
        {icon && (
          <span className="flex h-10 w-10 tight:size-8 tight:rounded-lg tight:*:size-6 shrink-0 items-center justify-center rounded-xl bg-[#0a1428] ring-1 ring-white/10">
            <Image src={icon} alt="" width={28} height={28} unoptimized={icon.endsWith('.svg')} className="h-7 w-7 rounded-lg" />
          </span>
        )}
        <Link
          href={`/builds/${app.slug}`}
          className="after:absolute after:inset-0 after:rounded-2xl after:content-[''] focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-cyan-400/60"
        >
          {app.name}
        </Link>
      </Heading>
      <p className="mt-1.5 text-[0.95rem] leading-snug text-slate-300 tight:mt-1 tight:text-[13px]">{app.tagline}</p>
      {tight && app.demo && (
        // Its real window, running in the browser on its page: try it before downloading.
        <p className="relative z-10 mt-2 hidden items-center gap-2 tight:flex" data-try-it={app.slug}>
          <Link
            // Its page opens on the live demo (on a phone, a tap on it starts it).
            href={`/builds/${app.slug}`}
            className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg whitespace-nowrap bg-linear-to-r from-cyan-500 to-blue-600 px-3 text-[13px] font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
          >
            <FiPlay aria-hidden="true" className="h-3.5 w-3.5 fill-current" />
            Try it out
            <span className="sr-only">: {app.name} in your browser</span>
          </Link>
          <span className="text-xs leading-tight text-slate-400">Preview before you download</span>
        </p>
      )}
      {isWindowsOnly(app.availableOn!) ? (
        // One line for a Windows-only app (owner, 2026-12-10: "just say windows only").
        <p className="mt-4 flex items-center gap-2 border-t border-white/6 pt-2.5 text-sm text-slate-200 tight:mt-2.5 tight:pt-2 tight:text-[13px]" data-windows-only>
          <FaWindows aria-hidden className="h-3.5 w-3.5" />
          Windows only
        </p>
      ) : (
        <dl className="mt-4 divide-y divide-white/6 border-t border-white/6 text-sm">
          {OSES.map(({ key, name, icon: Mark }) => {
            const support = app.availableOn![key]
            return (
              <div key={key} className="flex items-center justify-between gap-3 py-1.5" data-works={String(support.works)}>
                <dt className="flex items-center gap-2 text-slate-200">
                  <Mark aria-hidden className="h-3.5 w-3.5" />
                  {name}
                </dt>
                <dd className={`text-right ${status(support)}`}>{support.short}</dd>
              </div>
            )
          })}
        </dl>
      )}
      <span className="mt-auto flex items-center gap-1 pt-4 font-mono text-xs text-slate-400 tight:pt-2">
        Full story
        <FiArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        <span className="sr-only"> of {app.name}</span>
      </span>
    </li>
  )
}

export default function DesktopBuilds() {
  return (
    <section id="desktop-builds" className="mt-12 scroll-mt-24 md:mt-14" aria-labelledby="desktop-builds-heading" data-desktop-builds>
      <h2 id="desktop-builds-heading" className="text-2xl font-bold tracking-tight">
        Desktop apps{' '}
        <span className="bg-linear-to-r from-cyan-400 to-blue-500 bg-clip-text text-transparent">I&apos;ve built</span>
      </h2>
      <p className="mt-2 max-w-[640px] text-sm text-muted-blue">
        Apps that run on your computer. Each says which systems it runs on.
      </p>
      <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3" aria-label="Desktop apps I've built">
        {desktopApps().map((app) => (
          <DesktopAppCard key={app.slug} app={app} />
        ))}
      </ul>
    </section>
  )
}
