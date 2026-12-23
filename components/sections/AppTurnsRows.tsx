import Image from 'next/image'
import { FaWindows } from 'react-icons/fa6'
import { FiGithub, FiMousePointer, FiStar } from 'react-icons/fi'
import { desktopApps } from '@/components/builds/DesktopBuilds'
import MainButton from '@/components/kit-parts/MainButton'
import { AppTurn, AppTurnClip, AppTurnsRound, AppTurnToggle } from '@/components/sections/AppTurnsIslands'
import { CLIPS } from '@/components/sections/DesktopAppsClips'
import { LOOK } from '@/components/sections/DesktopAppsEven'
import Link from '@/components/ui/IntentLink'
import type { Build } from '@/data/builds'
import { BUILD_ICONS } from '@/lib/build-meta'
import { desktopDownloads, type PlatformDownload } from '@/lib/downloads'
import { formatStars, repoFromUrl, repoStars } from '@/lib/github-stars'

/** Pulse's and Traybay's windows are both 380px wide for real, so they show at one width, and so at one scale. */
const TALL_ROW = 'sm:grid sm:items-center sm:gap-x-10 md:gap-x-12 lg:gap-x-20'
const TALL_CLIP = 'max-sm:mx-auto max-sm:max-w-70'
const TALL_SIZES = '(min-width: 1536px) 380px, (min-width: 1280px) 340px, (min-width: 768px) 320px, 280px'

/**
 * In the order they take their turns. Every claim in the words is from the
 * app's entry in data/builds.tsx (or its README), and what they say of the clip
 * is what the clip shows.
 */
const ROWS = [
  {
    slug: 'scribe',
    lead: "Hold a hotkey, talk and let go, and your words land at the cursor in whatever app you're in.",
    more: "Many dictation tools stream your voice to the cloud and charge a subscription for something you use all day, so I built one that does neither: speech becomes text on your own PC. In the clip a line shows up as it's being said, then you get a look through the history, the settings and a change of theme.",
    short: {
      lead: 'Hold a hotkey, talk, and your words land wherever your cursor is.',
      more: 'Many dictation tools charge a subscription and stream your voice to the cloud, so I built one that runs on your own PC.',
    },
    demo: 'You can use a working copy right in your browser, on sample data, with nothing to install.',
    solid: 'bg-linear-to-r from-blue-600 to-sky-700 text-white hover:from-blue-700 hover:to-sky-800',
    // Under 1024px its window needs the whole width to be read.
    row: 'lg:grid lg:grid-cols-[minmax(0,59fr)_minmax(0,41fr)] lg:items-center lg:gap-x-12 xl:gap-x-14',
    clip: '',
    sizes: '(min-width: 1536px) 700px, (min-width: 1024px) 610px, 100vw',
  },
  {
    slug: 'pulse',
    lead: 'What your PC is busy with right now, and which apps are eating your memory.',
    more: 'I run coding agents all day and they were eating my RAM, and a monitor that costs about 100 MB every time I open it defeats the point. So Pulse is drawn natively, and takes about 12 MB open and 7 MB hidden in the tray. In the clip I check memory over the last day, open up WSL to see what each agent is using, then follow the warning about a nearly full drive to the drive itself.',
    short: {
      lead: 'See what your PC is busy with, and which apps are eating your memory.',
      more: 'I run coding agents all day and they were eating my RAM. Pulse itself takes about 12\u00a0MB open and 7\u00a0MB in the tray.',
    },
    demo: 'You can use the real panel right in your browser, on sample data, with nothing to install.',
    solid: LOOK.pulse.solid,
    row: `${TALL_ROW} sm:grid-cols-[minmax(0,1fr)_280px] md:grid-cols-[minmax(0,1fr)_320px] xl:grid-cols-[minmax(0,1fr)_340px] 2xl:grid-cols-[minmax(0,1fr)_380px]`,
    clip: `${TALL_CLIP} sm:order-last`,
    sizes: TALL_SIZES,
  },
  {
    slug: 'traybay',
    lead: 'One tray icon for your local apps, with the memory and CPU each one costs.',
    more: "I made a lot of local apps and didn't want a tray full of them, but I still wanted to see what each one costs and to stop and start them from one place. Any app that follows its open contract can join. In the clip one app is over its 1 GB memory warning, so it gets stopped and started again, then you see every app over a day and a week.",
    short: {
      lead: 'One tray icon for your local apps, with the memory and CPU each one costs.',
      more: "I made a lot of local apps and didn't want a tray full of them. Now I stop and start them from one place.",
    },
    demo: 'You can use the real app right in your browser, on sample data, with nothing to install.',
    solid: LOOK.traybay.solid,
    row: `${TALL_ROW} sm:grid-cols-[280px_minmax(0,1fr)] md:grid-cols-[320px_minmax(0,1fr)] xl:grid-cols-[340px_minmax(0,1fr)] 2xl:grid-cols-[380px_minmax(0,1fr)]`,
    clip: TALL_CLIP,
    sizes: TALL_SIZES,
  },
] as const
type Row = (typeof ROWS)[number]

/**
 * Round 3's actions, all three the site's main button: the demo, then the download and the star side
 * by side under it. On one line where the words are wide enough for that.
 */
async function Actions({ app, download, factsId }: { app: Build; download: PlatformDownload | null; factsId: string }) {
  const repo = app.github ? repoFromUrl(app.github) : null
  const stars = repo ? await repoStars(repo) : null
  const count = stars ? ` ${formatStars(stars)}` : ''
  return (
    <div className="@container mt-6">
      <div data-app-actions className="grid max-w-105 grid-cols-2 gap-3 @lg:flex @lg:max-w-none">
        <MainButton kind="white" href={`/builds/${app.slug}#live-demo`} to="intent" name={`Try it in your browser: ${app.name}`} icon={<FiMousePointer aria-hidden="true" />} className="col-span-2">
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
            name={`Star ${app.name} on GitHub (opens in a new tab)`}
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

async function App({ row, index, short }: { row: Row; index: number; short: boolean }) {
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
        <p className="mt-4 text-lg leading-7 2xl:text-xl 2xl:leading-8 font-medium text-pretty text-slate-100">{short ? row.short.lead : row.lead}</p>
        <p className="mt-3 text-base leading-7 text-pretty 2xl:text-lg 2xl:leading-8 text-muted-blue">{short ? row.short.more : row.more}</p>
        {short ? (
          <Actions app={app} download={download} factsId={`${id}-download`} />
        ) : (
          <>
            <p id={`${id}-demo`} className="mt-5 text-sm leading-6 text-pretty text-slate-300">
              {row.demo}
            </p>
            <div data-app-actions className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1">
              <Link
                href={`/builds/${app.slug}#live-demo`}
                aria-label={`Try it in your browser: ${app.name}`}
                aria-describedby={`${id}-demo`}
                className={`inline-flex h-11 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold whitespace-nowrap transition-colors duration-200 focus-visible:focus-ring ${row.solid}`}
              >
                <FiMousePointer className="size-4 shrink-0" aria-hidden="true" />
                Try it in your browser
              </Link>
              {download && (
                <a
                  href={download.href}
                  aria-describedby={`${id}-download`}
                  className="inline-flex h-11 items-center rounded-lg text-sm font-semibold whitespace-nowrap text-slate-300 transition-colors hover:text-white focus-visible:focus-ring"
                >
                  <span>
                    Download for <FaWindows className="mr-1 inline-block h-3.5 w-3.5 align-[-2px]" aria-hidden="true" />
                    Windows
                  </span>
                </a>
              )}
            </div>
          </>
        )}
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
 * Scribe, Pulse and Traybay, one playing at a time, each in a row of its own
 * (owner, 2026-12-22, on round 1: "not enough space between them", "the pulse
 * one is too big", "more commentary", and advertise the demo of each that you
 * can use; /preview/app-turns-2).
 *
 * - from 1024px the window is on one side and its words on the other, changing
 *   sides from row to row.
 * - from 640px Scribe's wide window takes the whole width with its words under
 *   it; Pulse and Traybay keep their rows.
 * - on a phone, one under another. Pulse and Traybay are 280px wide and centered:
 *   at full width Pulse was the biggest thing in the section (owner: "too big").
 *
 * `short` is round 3 (/preview/app-turns-3): shorter words, the site's main button for the demo,
 * the download and a star on GitHub.
 */
export default function AppTurnsRows({ short = false }: { short?: boolean }) {
  return (
    <AppTurnsRound rows>
      <ul aria-label="Desktop apps I've built" data-app-turns-list className="grid gap-y-24 sm:gap-y-28 lg:gap-y-36">
        {ROWS.map((row, index) => (
          <li key={row.slug} className="min-w-0">
            <App row={row} index={index} short={short} />
          </li>
        ))}
      </ul>
    </AppTurnsRound>
  )
}
