import Image from 'next/image'
import Link from 'next/link'
import { FaWindows } from 'react-icons/fa6'
import { FiDownload, FiFileText } from 'react-icons/fi'
import { desktopApps } from '@/components/builds/DesktopBuilds'
import ScribeActions from '@/components/sections/ScribeActions'
import RepoButtons from '@/components/ui/RepoButtons'
import type { Build } from '@/data/builds'
import { BUILD_ICONS } from '@/lib/build-meta'
import { desktopDownloads, type PlatformDownload } from '@/lib/downloads'

/**
 * Each app's look in its card: the picture of its window (a real one, from its
 * own UI or CI, never the owner's PC), one line on what it does (from its
 * build page's facts in data/builds.tsx), and its colour for the glow behind
 * the picture and for its download.
 */
export const LOOK: Record<string, { shot: string; alt: string; line: string; glow: string; solid: string }> = {
  scribe: {
    shot: '/builds/scribe/demo-home.webp',
    alt: "Scribe's window on its Home page: ready for dictation, today's stats and the last transcript",
    line: 'Hold a hotkey, talk and let go: your words land at the cursor. Your audio never leaves your PC.',
    glow: 'rgb(56 189 248 / 0.22)',
    // ScribeActions keeps its own blue.
    solid: '',
  },
  pulse: {
    shot: '/builds/pulse/panel-compact-dark.webp',
    alt: "Pulse's compact panel, dark: processor and memory tiles, the top apps by memory, and graphics, drive and network tiles (sample data)",
    line: 'Processor, memory, graphics, drives and network at a glance, in about 12 MB of memory.',
    glow: 'rgb(52 211 153 / 0.2)',
    solid: 'bg-emerald-400 text-slate-950 hover:bg-emerald-300',
  },
  traybay: {
    shot: '/builds/traybay/hub.webp',
    alt: "Traybay's hub in its CI test run: the status, a stand-in test app with its stop button, and Traybay itself at 7 MB",
    line: 'Your local apps in one native tray, with the memory and CPU each one costs.',
    glow: 'rgb(34 211 238 / 0.2)',
    solid: 'bg-cyan-400 text-slate-950 hover:bg-cyan-300',
  },
}

/** The same box as ScribeActions' buttons, so the three cards' buttons line up. */
const button =
  'inline-flex h-10 w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl px-3 text-sm font-semibold transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 min-[360px]:px-4'
const outline = `${button} border border-white/12 bg-white/4 text-slate-200 hover:border-white/20 hover:bg-white/8 hover:text-white`

/**
 * Pulse's and Traybay's two main buttons, laid out as Scribe's (ScribeActions):
 * the Windows download in the app's colour, then Full story, and what the
 * download fetches on the line under them. Both are Windows only, so the
 * download leads for every visitor. `rowClassName` says when the two sit side
 * by side: where the column has room, unless the layout knows better.
 */
export function AppActions({
  app,
  download,
  solid,
  rowClassName = '@md:grid-cols-2',
}: {
  app: Build
  download: PlatformDownload
  solid: string
  rowClassName?: string
}) {
  const note = `${app.slug}-download-note`
  return (
    <div className="@container">
      <div className={`grid gap-2 ${rowClassName}`}>
        <a href={download.href} aria-describedby={note} className={`${button} border border-transparent ${solid}`}>
          <FiDownload className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            Download for <FaWindows className="mr-1 inline-block h-3.5 w-3.5 align-[-2px]" aria-hidden="true" />
            Windows
          </span>
        </a>
        <Link href={`/builds/${app.slug}`} className={outline}>
          <FiFileText className="h-4 w-4 shrink-0" aria-hidden="true" />
          Full story
          <span className="sr-only"> of {app.name}</span>
        </Link>
      </div>
      <p id={note} className="mt-1.5 min-h-8 text-xs leading-4 text-pretty text-slate-400">
        {download.facts}
      </p>
    </div>
  )
}

/** One desktop app as a card, the same size and weight as the other two. */
async function AppCard({ app, heading: Heading }: { app: Build; heading: 'h4' | 'h5' }) {
  const look = LOOK[app.slug]
  const icon = BUILD_ICONS[app.slug]
  const download = (await desktopDownloads(app.slug)).windows
  return (
    // From 1024px each card takes the list's five rows (a subgrid): its window, name and tagline,
    // line, "Windows only" and buttons, so each row lines up across the three cards whatever wraps.
    <li className="min-w-0 lg:row-span-5 lg:grid lg:grid-rows-subgrid">
      <article
        aria-labelledby={`${app.slug}-app-title`}
        data-desktop-app-card={app.slug}
        className="group/app flex h-full flex-col rounded-2xl border border-white/8 bg-white/[0.02] p-2 transition-colors duration-200 hover:border-white/15 hover:bg-white/[0.035] lg:row-span-5 lg:grid lg:grid-rows-subgrid"
      >
        {/* The app's window on a glow of its colour. */}
        <div
          className="relative aspect-[2/1] overflow-hidden rounded-xl border border-white/6 bg-[#060d1a] lg:aspect-[16/10]"
          style={{ backgroundImage: `radial-gradient(70% 80% at 50% 100%, ${look.glow}, transparent)` }}
        >
          <Image
            src={look.shot}
            alt={look.alt}
            fill
            sizes="(min-width: 1024px) 380px, 100vw"
            className="object-contain p-4 drop-shadow-[0_12px_24px_rgb(0_0_0/0.45)] sm:p-5"
          />
        </div>
          <div className="flex items-center gap-3 px-2 pt-4 sm:px-3" data-app-row="name">
            {icon && (
              <Image
                src={icon}
                alt=""
                width={40}
                height={40}
                unoptimized={icon.endsWith('.svg')}
                className="h-10 w-10 shrink-0 rounded-xl ring-1 ring-white/10"
              />
            )}
            <div className="min-w-0">
              <Heading id={`${app.slug}-app-title`} className="text-xl leading-tight font-bold tracking-tight text-slate-50">
                {app.name}
              </Heading>
              <p className="text-sm font-semibold text-blue-300">{app.tagline}</p>
            </div>
          </div>
          <p className="px-2 pt-3 text-sm leading-relaxed text-pretty text-[#9cadc5] sm:px-3" data-app-row="line">
            {look.line}
          </p>
          <p className="flex items-center gap-1.5 self-start px-2 pt-2 text-xs font-semibold text-slate-300 sm:px-3" data-windows-only>
            <FaWindows aria-hidden className="h-3 w-3" />
            Windows only
          </p>
          <div className="mt-auto px-2 pt-4 pb-2 sm:px-3" data-app-row="actions">
            {app.slug === 'scribe' && download ? (
              <ScribeActions download={download} story="/builds/scribe" />
            ) : download ? (
              <AppActions app={app} download={download} solid={look.solid} />
            ) : null}
            {app.github && (
              <RepoButtons href={app.github} name={app.name} className="mt-1 w-full" halfClassName="h-10" emptyStarLabel="Star" />
            )}
          </div>
      </article>
    </li>
  )
}

/**
 * The preview's desktop apps (owner, 2026-12-13: "We can just have Scribe,
 * Pulse and Traybay all kind of being there together"): the three as equal
 * cards, three across from 1024px and stacked below that, in data/builds.tsx's
 * order. Each has its window, its line, its download (Scribe's knows the
 * visitor's system, ScribeActions), Full story and Star | GitHub. The live
 * homepage keeps Scribe's row over the two smaller cards (BuiltToolsGrid).
 */
export default function DesktopAppsEven({ heading = 'h5' }: { heading?: 'h4' | 'h5' }) {
  return (
    // No row gap from 1024px: the cards' subgrids share the rows, and a gap would open inside each card.
    <ul className="grid gap-4 lg:grid-cols-3 lg:gap-x-5 lg:gap-y-0" aria-label="Desktop apps I've built" data-desktop-apps-even>
      {desktopApps()
        .filter((app) => LOOK[app.slug])
        .map((app) => (
          <AppCard key={app.slug} app={app} heading={heading} />
        ))}
    </ul>
  )
}
