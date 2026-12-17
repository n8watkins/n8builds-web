import Image from 'next/image'
import Link from 'next/link'
import { FiArrowUpRight } from 'react-icons/fi'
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

const status = (support: OsSupport) => (support.works ? 'text-emerald-300' : 'text-slate-400')

/** The desktop apps, in data/builds.tsx's order (Scribe, Pulse, Traybay). */
export const desktopApps = () => builds.filter((b) => b.category === 'Desktop app' && b.availableOn)

/**
 * One desktop app: its icon and name (the link to its page, covering the
 * card), its tagline, and a row per system saying whether it runs there.
 * `heading` is the name's level: h3 on /builds, lower inside a page's part.
 */
export function DesktopAppCard({ app, heading: Heading = 'h3' }: { app: Build; heading?: 'h3' | 'h4' | 'h5' }) {
  const icon = BUILD_ICONS[app.slug]
  return (
    <li
      data-desktop-build={app.slug}
      className="relative flex flex-col rounded-2xl border border-white/8 bg-white/2 p-5 transition-colors hover:border-cyan-400/45 hover:bg-white/5 tight:p-3.5"
    >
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
      <p className="mt-2 max-w-[640px] text-sm text-[#9cadc5]">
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
