import Image from 'next/image'
import type { ReactNode } from 'react'
import { desktopApps } from '@/components/builds/DesktopBuilds'
import { AppActions, LOOK } from '@/components/sections/DesktopAppsEven'
import { ProjectTour, type ProjectTourVideo } from '@/components/sections/FeaturedProjectIslands'
import ScribeActions from '@/components/sections/ScribeActions'
import { SCRIBE_TOUR } from '@/components/sections/ScribeToolRow'
import RepoButtons from '@/components/ui/RepoButtons'
import type { Build } from '@/data/builds'
import { BUILD_ICONS } from '@/lib/build-meta'
import { desktopDownloads } from '@/lib/downloads'

/**
 * Each app's clip is its own window and nothing else, in a frame of the clip's
 * own shape, so nothing is cropped or padded. Pulse's and Traybay's frames round
 * their corners as their windows do (12px at 380px wide, so 3.16% of the width):
 * the clip fills those corners with the window's color, and the frame cuts them.
 */
export const CLIPS: Record<string, { tour: ProjectTourVideo; aspect: string; frame: string; sizes: string }> = {
  scribe: {
    tour: SCRIBE_TOUR,
    aspect: 'aspect-16/10',
    frame: 'rounded-2xl border border-white/8',
    sizes: '(min-width: 1536px) 750px, (min-width: 1024px) 640px, 100vw',
  },
  pulse: {
    tour: {
      webm: '/builds/pulse/clip-app.webm',
      mp4: '/builds/pulse/clip-app.mp4',
      poster: '/builds/pulse/clip-app-poster.webp',
      alt: "Pulse's tray panel in use, on sample data: memory over an hour and a day, the top apps by memory and by processor, what WSL is running, an almost full drive's warning, and the drives",
    },
    aspect: 'aspect-[1140/1860]',
    // The window draws its own hairline.
    frame: 'rounded-[3.16cqw]',
    sizes: '(min-width: 1536px) 480px, (min-width: 1024px) 425px, (min-width: 640px) 38vw, 100vw',
  },
  traybay: {
    tour: {
      webm: '/builds/traybay/clip-app.webm',
      mp4: '/builds/traybay/clip-app.mp4',
      poster: '/builds/traybay/clip-app-poster.webp',
      alt: "Traybay's hub in use, on sample data: a local app over its memory warning is opened, stopped and started again, then every app's memory and CPU over a day and a week",
    },
    aspect: 'aspect-[1140/1200]',
    // This window has no hairline of its own; without one its dark edge is lost on the page.
    frame: 'rounded-[3.16cqw] ring-1 ring-white/10',
    sizes: '(min-width: 1024px) 330px, (min-width: 640px) 56vw, 100vw',
  },
}

function Clip({ app }: { app: Build }) {
  const { tour, aspect, frame, sizes } = CLIPS[app.slug]
  return (
    <div data-app-clip={app.slug} className="@container w-full min-w-0 self-start">
      <ProjectTour title={app.name} tour={tour} className="w-full" frameClassName={frame} aspect={aspect} sizes={sizes} noun="clip" />
    </div>
  )
}

/** The app's icon, name, tagline and one line on what it does (DesktopAppsEven's). */
function Words({ app }: { app: Build }) {
  const icon = BUILD_ICONS[app.slug]
  return (
    <div>
      <div className="flex items-center gap-3">
        {icon && (
          <Image src={icon} alt="" width={44} height={44} unoptimized={icon.endsWith('.svg')} className="size-11 shrink-0 rounded-xl ring-1 ring-white/10" />
        )}
        <div className="min-w-0">
          <h5 id={`${app.slug}-clip-title`} className="text-2xl leading-tight font-bold tracking-tight text-slate-50">
            {app.name}
          </h5>
          <p className="text-sm leading-snug font-semibold text-blue-300">{app.tagline}</p>
        </div>
      </div>
      <p className="mt-3 text-sm leading-relaxed text-pretty text-muted-blue">{LOOK[app.slug].line}</p>
    </div>
  )
}

/**
 * The download, Full story and Star | GitHub. The line on what the download
 * fetches is for screen readers only here: the taglines and buttons already say
 * Windows, and the size and version are on each app's page.
 */
async function Actions({ app, rowClassName }: { app: Build; rowClassName?: string }) {
  const download = (await desktopDownloads(app.slug)).windows
  return (
    <div className="mt-auto flex flex-col gap-2 [&_[id$=download-note]]:sr-only" data-app-actions>
      {download &&
        (app.slug === 'scribe' ? (
          <ScribeActions download={download} story="/builds/scribe" />
        ) : (
          <AppActions app={app} download={download} solid={LOOK[app.slug].solid} rowClassName={rowClassName} />
        ))}
      {app.github && <RepoButtons href={app.github} name={app.name} className="w-full" halfClassName="h-10" emptyStarLabel="Star" />}
    </div>
  )
}

function App({ app, className, children }: { app: Build; className: string; children: ReactNode }) {
  return (
    <li className={className}>
      <article aria-labelledby={`${app.slug}-clip-title`} data-clip-app={app.slug} className="contents">
        {children}
      </article>
    </li>
  )
}

/**
 * Scribe, Pulse and Traybay as videos of their own windows, on the homepage
 * (owner, 2026-12-21, live since 2026-12-22; his standard is "the entire
 * component is the video"). One wide window and two tall ones, fitted so no side is left
 * short:
 *
 * - from 1024px, one block: Scribe over Traybay on the left, Pulse's full
 *   height on the right. Traybay's words sit beside its clip.
 * - from 640px, Scribe across the top and the other two under it. Their
 *   columns are split so both clips come out the same height (their
 *   width:height are 0.613 and 0.95).
 * - on a phone, one under another at full width.
 */
export default function DesktopAppsClips() {
  const app = (slug: string) => desktopApps().find((a) => a.slug === slug)!
  const [scribe, pulse, traybay] = [app('scribe'), app('pulse'), app('traybay')]
  return (
    <ul
      aria-label="Desktop apps I've built"
      data-desktop-apps-clips
      // Pulse's column and Traybay's (below) are sized together so that the two sides of the block end
      // level at every width: as the page widens, Pulse's clip grows by as much as Scribe's and Traybay's do.
      className="grid gap-x-6 gap-y-10 sm:grid-cols-[613fr_950fr] lg:grid-cols-[minmax(0,1fr)_calc(33.5%+60px)] lg:grid-rows-[auto_1fr] lg:gap-y-8"
    >
      <App app={scribe} className="flex flex-col gap-4 sm:col-span-2 lg:col-span-1">
        <Clip app={scribe} />
        <div className="grid gap-4 sm:grid-cols-2 sm:gap-6">
          <Words app={scribe} />
          <Actions app={scribe} />
        </div>
      </App>
      <App app={pulse} className="flex min-w-0 flex-col gap-4 lg:row-span-2">
        <Clip app={pulse} />
        <Words app={pulse} />
        <Actions app={pulse} rowClassName="lg:grid-cols-[auto_1fr]" />
      </App>
      <App app={traybay} className="flex min-w-0 flex-col gap-4 lg:grid lg:grid-cols-[calc(18.8%+198.5px)_minmax(0,1fr)] lg:gap-x-5">
        <Clip app={traybay} />
        <div className="flex flex-1 flex-col gap-4">
          <Words app={traybay} />
          {/* Tighter buttons where this column is at its narrowest, so the download's words fit it. */}
          <Actions app={traybay} rowClassName="grid-cols-[minmax(0,1fr)] lg:max-xl:*:px-2!" />
        </div>
      </App>
    </ul>
  )
}
