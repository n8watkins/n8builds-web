import Image from 'next/image'
import { desktopApps } from '@/components/builds/DesktopBuilds'
import { AppTurn, AppTurnActions, AppTurnClip, AppTurnsRound } from '@/components/sections/AppTurnsIslands'
import { CLIPS } from '@/components/sections/DesktopAppsClips'
import { LOOK } from '@/components/sections/DesktopAppsEven'
import { BUILD_ICONS } from '@/lib/build-meta'
import { desktopDownloads } from '@/lib/downloads'

/** In the order they take their turns: each app's one line (the live cards' words, cut to one sentence) and how wide its video shows. */
const TURNS = [
  {
    slug: 'scribe',
    line: 'Hold a hotkey, talk and let go: your words land at the cursor.',
    solid: 'bg-linear-to-r from-blue-600 to-sky-700 text-white hover:from-blue-700 hover:to-sky-800',
    sizes: '(min-width: 1536px) 690px, (min-width: 1280px) 600px, 100vw',
  },
  {
    slug: 'pulse',
    line: 'Processor, memory, graphics, drives and network at a glance.',
    solid: LOOK.pulse.solid,
    sizes: '(min-width: 1536px) 520px, (min-width: 1280px) 450px, (min-width: 640px) 38vw, 100vw',
  },
  {
    slug: 'traybay',
    line: 'Your local apps in one native tray, with the memory and CPU each one costs.',
    solid: LOOK.traybay.solid,
    sizes: '(min-width: 1536px) 390px, (min-width: 1280px) 335px, (min-width: 640px) 56vw, 100vw',
  },
] as const
type Turn = (typeof TURNS)[number]

function Name({ slug, name }: { slug: string; name: string }) {
  const icon = BUILD_ICONS[slug]
  return (
    <div className="flex items-center gap-3">
      {icon && <Image src={icon} alt="" width={44} height={44} unoptimized={icon.endsWith('.svg')} className="size-11 shrink-0 rounded-xl ring-1 ring-white/10" />}
      <h5 id={`${slug}-turn-title`} className="text-2xl leading-tight font-bold tracking-tight text-slate-50">
        {name}
      </h5>
    </div>
  )
}

const LINE = 'text-[0.9rem] leading-6 text-pretty text-muted-blue'

/** Side by side under Scribe, Pulse's narrow column wraps first: Traybay's line and buttons take the same room, so the two end level. */
const TWO_UP_LINE = 'sm:max-md:min-h-18 md:max-xl:min-h-12'
// Its column is narrower than the button with its icon until 768px.
const TWO_UP_ACTIONS = 'sm:max-xl:flex-col sm:max-xl:items-start sm:max-md:[&>a:first-child>svg]:hidden'

async function App({ turn, index, className, words }: { turn: Turn; index: number; className: string; words: { box: string; line: string; actions: string } }) {
  const app = desktopApps().find((a) => a.slug === turn.slug)!
  const download = (await desktopDownloads(app.slug)).windows
  const { tour, aspect, frame } = CLIPS[app.slug]
  return (
    <AppTurn app={index} slug={app.slug} labelledBy={`${app.slug}-turn-title`} className={className}>
      <AppTurnClip app={index} slug={app.slug} name={app.name} tour={tour} aspect={aspect} frame={frame} sizes={turn.sizes} />
      <div className={words.box}>
        <Name slug={app.slug} name={app.name} />
        <p className={`${LINE} ${words.line}`}>{turn.line}</p>
        {download && <AppTurnActions slug={app.slug} name={app.name} download={download} solid={turn.solid} className={words.actions} />}
      </div>
    </AppTurn>
  )
}

/**
 * Scribe, Pulse and Traybay as videos of their own windows, one playing at a
 * time (owner, 2026-12-22: "extra room and then having the video play one at a
 * time"; /preview/app-turns). Each has its window, name, one line, one main
 * button and a link to its story, so the room goes to wide gaps.
 *
 * - from 1280px, one block, all three on one screen: Scribe over Traybay on the
 *   left, Pulse's full height on the right. Traybay's words sit beside its clip.
 * - from 640px, Scribe across the top and the other two level under it (their
 *   width:height are 0.613 and 0.95, so their columns are too). The block would
 *   make Scribe and Traybay too small to read here.
 * - on a phone, one under another at full width.
 */
export default function AppTurns() {
  const [scribe, pulse, traybay] = TURNS
  return (
    <AppTurnsRound>
      <ul
        aria-label="Desktop apps I've built"
        data-app-turns-list
        // From 1280px Pulse's column, and Traybay's clip in the left one, are sized together so both sides end level at every width.
        className="grid gap-y-14 sm:grid-cols-[613fr_950fr] sm:gap-x-8 xl:grid-cols-[minmax(0,1fr)_calc(43.75%-28px)] xl:grid-rows-[auto_1fr] xl:gap-x-10 xl:gap-y-16"
      >
        <li className="min-w-0 sm:col-span-2 xl:col-span-1">
          <App
            turn={scribe}
            index={0}
            className="flex flex-col gap-5"
            words={{
              box: 'grid gap-y-2 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center',
              line: 'sm:order-last sm:col-span-2',
              actions: 'max-sm:mt-2',
            }}
          />
        </li>
        <li className="min-w-0 xl:row-span-2">
          <App
            turn={pulse}
            index={1}
            className="flex h-full flex-col gap-5"
            words={{ box: 'flex flex-1 flex-col gap-2', line: TWO_UP_LINE, actions: `mt-auto pt-2 ${TWO_UP_ACTIONS}` }}
          />
        </li>
        <li className="min-w-0">
          <App
            turn={traybay}
            index={2}
            className="flex h-full flex-col gap-5 xl:grid xl:grid-cols-[calc(61.2%-33px)_minmax(0,1fr)] xl:gap-x-6"
            words={{ box: 'flex flex-1 flex-col gap-2 xl:justify-center', line: TWO_UP_LINE, actions: `mt-auto pt-2 xl:mt-0 ${TWO_UP_ACTIONS}` }}
          />
        </li>
      </ul>
    </AppTurnsRound>
  )
}
