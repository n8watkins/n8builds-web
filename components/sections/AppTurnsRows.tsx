import Image from 'next/image'
import { FaWindows } from 'react-icons/fa6'
import { FiGithub, FiMousePointer, FiStar } from 'react-icons/fi'
import { desktopApps } from '@/components/builds/DesktopBuilds'
import MainButton from '@/components/kit-parts/MainButton'
import { AppTurn, AppTurnClip, AppTurnsRound, AppTurnToggle } from '@/components/sections/AppTurnsIslands'
import type { ProjectTourVideo } from '@/components/sections/FeaturedProjectIslands'
import { SCRIBE_TOUR } from '@/components/sections/ScribeToolRow'
import type { Build } from '@/data/builds'
import { BUILD_ICONS } from '@/lib/build-meta'
import { desktopDownloads, type PlatformDownload } from '@/lib/downloads'
import { repoFromUrl, repoStars, shownStars } from '@/lib/github-stars'

/**
 * Each app's clip is its own window and nothing else, in a frame of the clip's
 * own shape, so nothing is cropped or padded. Pulse's and Traybay's frames round
 * their corners as their windows do (12px at 380px wide, so 3.16% of the width):
 * the clip fills those corners with the window's color, and the frame cuts them.
 */
const CLIPS: Record<string, { tour: ProjectTourVideo; aspect: string; frame: string }> = {
  scribe: {
    tour: SCRIBE_TOUR,
    aspect: 'aspect-16/10',
    frame: 'rounded-2xl border border-white/8',
  },
  pulse: {
    tour: {
      webm: '/builds/pulse/clip-app.webm',
      mp4: '/builds/pulse/clip-app.mp4',
      phoneMp4: '/builds/pulse/clip-app-phone.mp4',
      poster: '/builds/pulse/clip-app-poster.webp',
      alt: "Pulse's tray panel in use, on sample data: memory over an hour and a day, the top apps by memory and by processor, what WSL is running, an almost full drive's warning, and the drives",
    },
    aspect: 'aspect-[1140/1860]',
    // The window draws its own hairline.
    frame: 'rounded-[3.16cqw]',
  },
  traybay: {
    tour: {
      webm: '/builds/traybay/clip-app.webm',
      mp4: '/builds/traybay/clip-app.mp4',
      phoneMp4: '/builds/traybay/clip-app-phone.mp4',
      poster: '/builds/traybay/clip-app-poster.webp',
      alt: "Traybay's hub in use, on sample data: a local app over its memory warning is opened, stopped and started again, then every app's memory and CPU over a day and a week",
    },
    aspect: 'aspect-[1140/1200]',
    // This window has no hairline of its own; without one its dark edge is lost on the page.
    frame: 'rounded-[3.16cqw] ring-1 ring-white/10',
  },
}

/** Pulse's and Traybay's windows are both 380px wide for real, so they show at one width, and so at one scale. */
const TALL_ROW = 'sm:grid sm:items-center sm:gap-x-10 md:gap-x-12 lg:gap-x-20'
const TALL_CLIP = 'max-sm:mx-auto max-sm:max-w-70'
const TALL_SIZES = '(min-width: 1536px) 380px, (min-width: 1280px) 340px, (min-width: 768px) 320px, 280px'

/**
 * In the order they take their turns. The words are short (owner, 2026-12-22): one line on
 * what the app does and one or two on why, 40 words at most; what the clip shows is left to
 * the clip. Every claim is from the app's entry in data/builds.tsx (or its README).
 */
const ROWS = [
  {
    slug: 'scribe',
    lead: 'Hold a hotkey, talk, and your words land wherever your cursor is.',
    more: 'Many dictation tools charge a subscription and stream your voice to the cloud, so I built one that runs on your own PC.',
    // Under 1024px its window needs the whole width to be read.
    row: 'lg:grid lg:grid-cols-[minmax(0,59fr)_minmax(0,41fr)] lg:items-center lg:gap-x-12 xl:gap-x-14',
    clip: '',
    sizes: '(min-width: 1536px) 700px, (min-width: 1024px) 610px, 100vw',
  },
  {
    slug: 'pulse',
    lead: 'See what your PC is busy with, and which apps are eating your memory.',
    more: 'I run coding agents all day and they were eating my RAM. Pulse itself takes about 12\u00a0MB open and 7\u00a0MB in the tray.',
    row: `${TALL_ROW} sm:grid-cols-[minmax(0,1fr)_280px] md:grid-cols-[minmax(0,1fr)_320px] xl:grid-cols-[minmax(0,1fr)_340px] 2xl:grid-cols-[minmax(0,1fr)_380px]`,
    clip: `${TALL_CLIP} sm:order-last`,
    sizes: TALL_SIZES,
  },
  {
    slug: 'traybay',
    lead: 'One tray icon for your local apps, with the memory and CPU each one costs.',
    more: "I made a lot of local apps and didn't want a tray full of them. Now I stop and start them from one place.",
    row: `${TALL_ROW} sm:grid-cols-[280px_minmax(0,1fr)] md:grid-cols-[320px_minmax(0,1fr)] xl:grid-cols-[340px_minmax(0,1fr)] 2xl:grid-cols-[380px_minmax(0,1fr)]`,
    clip: TALL_CLIP,
    sizes: TALL_SIZES,
  },
] as const
type Row = (typeof ROWS)[number]

/**
 * All three actions are the site's main button: the demo, then the download and the star side
 * by side under it. On one line where the words are wide enough for that.
 */
async function Actions({ app, download, factsId }: { app: Build; download: PlatformDownload | null; factsId: string }) {
  const repo = app.github ? repoFromUrl(app.github) : null
  const stars = shownStars(repo ? await repoStars(repo) : null)
  const count = stars ? ` ${stars}` : ''
  return (
    <div className="@container mt-6">
      {/* In a narrow column the two half-width buttons give up side padding, so "Download" stays centered. */}
      <div data-app-actions className="grid max-w-105 grid-cols-2 gap-3 @max-[18rem]:[&_[data-kind=secondary]>span]:px-2! @lg:flex @lg:max-w-none">
        <MainButton light href={`/builds/${app.slug}#live-demo`} to="intent" name={`Try it in your browser: ${app.name}`} icon={<FiMousePointer aria-hidden="true" />} className="col-span-2">
          Try it in your browser
        </MainButton>
        {download && (
          <MainButton kind="secondary" href={download.href} to="file" name={`Download ${app.name} for Windows`} describedBy={factsId} icon={<FaWindows aria-hidden="true" />}>
            Download
          </MainButton>
        )}
        {app.github && (
          <MainButton
            kind="secondary"
            href={app.github}
            to="site"
            // The name starts with the words on the button, count included, so saying them presses it.
            name={`Star${count} ${app.name} on GitHub (opens in a new tab)`}
            icon={
              <>
                {/* The smallest phones have room for one mark. */}
                <FiGithub aria-hidden="true" className="max-[374px]:hidden" />
                <FiStar aria-hidden="true" className="fill-current text-amber-300" />
              </>
            }
          >
            {`Star${count}`}
          </MainButton>
        )}
      </div>
    </div>
  )
}

async function App({ row, index }: { row: Row; index: number }) {
  const app = desktopApps().find((a) => a.slug === row.slug)!
  const download = (await desktopDownloads(app.slug)).windows
  const { tour, aspect, frame } = CLIPS[app.slug]
  const icon = BUILD_ICONS[app.slug]
  const id = `${app.slug}-turn`
  return (
    <AppTurn app={index} slug={app.slug} labelledBy={`${id}-title`} className={`flex flex-col gap-y-6 ${row.row}`}>
      <div className={`w-full min-w-0 ${row.clip}`}>
        <AppTurnClip app={index} slug={app.slug} name={app.name} tour={tour} aspect={aspect} frame={frame} sizes={row.sizes} />
      </div>
      <div className="min-w-0 max-w-150 2xl:max-w-168" data-app-words>
        <div className="flex items-center gap-3">
          {icon && <Image src={icon} alt="" width={44} height={44} unoptimized={icon.endsWith('.svg')} className="size-11 shrink-0 rounded-xl ring-1 ring-white/10" />}
          <h5 id={`${id}-title`} className="text-2xl leading-tight font-bold tracking-tight text-slate-50">
            {app.name}
          </h5>
          <AppTurnToggle app={index} />
        </div>
        <p className="mt-4 text-lg leading-7 2xl:text-xl 2xl:leading-8 font-medium text-pretty text-slate-100">{row.lead}</p>
        <p className="mt-3 text-base leading-7 text-pretty 2xl:text-lg 2xl:leading-8 text-muted-blue">{row.more}</p>
        <Actions app={app} download={download} factsId={`${id}-download`} />
        {download && (
          <p id={`${id}-download`} className="sr-only">
            {download.facts}
          </p>
        )}
      </div>
    </AppTurn>
  )
}

/**
 * Scribe, Pulse and Traybay on the homepage, one playing at a time, each in a row of its own
 * (owner, 2026-12-22: "not enough space between them", "the pulse one is too big", advertise
 * the demo of each that you can use, shorter words, better buttons and a GitHub star button;
 * live since 2026-12-23).
 *
 * - from 1024px the window is on one side and its words on the other, changing
 *   sides from row to row.
 * - from 640px Scribe's wide window takes the whole width with its words under
 *   it; Pulse and Traybay keep their rows.
 * - on a phone, one under another. Pulse and Traybay are 280px wide and centered:
 *   at full width Pulse was the biggest thing in the section (owner: "too big").
 */
export default function AppTurnsRows() {
  return (
    <AppTurnsRound>
      <ul aria-label="Desktop apps I've built" data-app-turns-list className="grid gap-y-24 sm:gap-y-28 lg:gap-y-36">
        {ROWS.map((row, index) => (
          <li key={row.slug} className="min-w-0">
            <App row={row} index={index} />
          </li>
        ))}
      </ul>
    </AppTurnsRound>
  )
}
