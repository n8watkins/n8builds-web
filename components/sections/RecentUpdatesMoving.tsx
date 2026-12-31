import Image from 'next/image'
import { FiArrowRight, FiArrowUpRight, FiFile, FiMic, FiMonitor, FiVolume2 } from 'react-icons/fi'
import { ProjectTour } from '@/components/sections/FeaturedProjectIslands'
import LabSubheader from '@/components/sections/LabSubheader'
import { SCRIBE_TOUR } from '@/components/sections/ScribeToolRow'
import UpdateClip from '@/components/sections/UpdateClip'
import IntentLink from '@/components/ui/IntentLink'
import { MegaphoneIcon } from '@/components/ui/PartIcons'
import Reveal from '@/components/ui/Reveal'
import { newestUpdates, SCRIBE_NEWS, type ScribeNewsIcon, type SiteUpdate } from '@/data/updates'
import { formatPostDate } from '@/lib/blog-utils'
import { media } from '@/lib/media'

/**
 * "Recent updates" with moving games and a part for Scribe (owner, 2026-12-30: the games "moving and
 * working" as on n8games, "werwulf first, then coldsmoke and lighthouse keeper below it", and "a sub
 * category with some of the features explained linking to the scribe build page").
 *
 * The games: from 768px three cards side by side, the newest first. On a phone the newest is a whole
 * card and the others a row each under it. Scribe under them: its tour beside what is new in it.
 */
export default function RecentUpdatesMoving() {
  const games = newestUpdates().filter((update) => update.clip)

  return (
    <section id="updates" aria-labelledby="updates-heading" className="lab-accent-updates lab-part-wash relative z-10 pt-2 pb-10 md:pt-4 md:pb-12">
      <div className="mx-auto max-w-site px-5 sm:px-8">
        <Reveal>
          <LabSubheader id="updates-heading" title="Recent updates" icon={<MegaphoneIcon />} />
          <h4 className={partTitle}>New games</h4>
          <ul className="mt-3 grid gap-2.5 md:mt-4 md:grid-cols-3 md:gap-4 lg:gap-5">
            {games.map((game, i) => (
              <li key={game.slug}>
                <GameCard game={game} lead={i === 0} />
              </li>
            ))}
          </ul>
        </Reveal>
        <Reveal className="mt-9 md:mt-11">
          <h4 className={partTitle}>New in Scribe</h4>
          <ScribeNews />
        </Reveal>
      </div>
    </section>
  )
}

const partTitle = 'text-lg font-bold tracking-tight text-slate-100 md:text-xl'

const card =
  'rounded-2xl border border-white/8 bg-white/2 transition-[border-color,background-color,translate] duration-200 hover:border-cyan-400/30 hover:bg-white/4'

function GameCard({ game, lead }: { game: SiteUpdate; lead: boolean }) {
  return (
    <a
      href={game.href}
      target="_blank"
      rel="noopener noreferrer"
      className={`group flex h-full overflow-hidden hover:-translate-y-0.5 focus-visible:focus-ring motion-reduce:hover:translate-y-0 md:flex-col ${card} ${
        lead ? 'flex-col' : 'items-start gap-3 p-2.5 md:gap-0 md:p-0'
      }`}
    >
      <span className={`relative block shrink-0 overflow-hidden md:aspect-[16/10] md:w-full md:rounded-none ${lead ? 'aspect-[16/10] w-full' : 'aspect-[4/3] w-28 rounded-lg xs:w-32'}`}>
        <Image
          src={media(`/updates/${game.slug}.webp`)}
          alt=""
          fill
          sizes={lead ? '(min-width: 1280px) 420px, (min-width: 768px) 33vw, 100vw' : '(min-width: 1280px) 420px, (min-width: 768px) 33vw, 128px'}
          className="object-cover"
        />
        <UpdateClip
          label={game.clip!}
          files={{ webm: media(`/updates/${game.slug}.webm`), mp4: media(`/updates/${game.slug}.mp4`), phone: media(`/updates/${game.slug}-phone.mp4`) }}
        />
      </span>
      <span className={`flex min-w-0 flex-1 flex-col md:w-full md:p-4 lg:p-5 ${lead ? 'p-4' : ''}`}>
        <time dateTime={game.date} className="font-mono text-xs text-slate-400">
          {formatPostDate(game.date)}
        </time>
        <h5
          className={`leading-snug font-bold tracking-tight text-slate-50 transition-colors group-hover:text-cyan-100 md:mt-1.5 md:text-lg lg:text-xl ${
            lead ? 'mt-1 text-xl' : 'mt-0.5 text-base'
          }`}
        >
          {game.title}
        </h5>
        <span className={`leading-snug text-pretty text-muted-blue md:mt-1.5 md:text-sm md:leading-relaxed ${lead ? 'mt-1.5 text-sm' : 'mt-1 text-[13px]'}`}>{game.line}</span>
        <span className={`inline-flex items-center gap-1.5 font-semibold text-cyan-300 transition-colors group-hover:text-cyan-200 md:mt-auto md:pt-4 md:text-sm ${lead ? 'mt-3 text-sm' : 'mt-1.5 text-[13px]'}`}>
          {game.action}
          <FiArrowUpRight className="size-4" aria-hidden />
        </span>
      </span>
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  )
}

const ICONS: Record<ScribeNewsIcon, typeof FiMic> = { voice: FiVolume2, native: FiMonitor, file: FiFile, quiet: FiMic }

function ScribeNews() {
  return (
    <article aria-labelledby="scribe-news-title" className={`mt-3 overflow-hidden md:mt-4 lg:grid lg:grid-cols-[minmax(0,56fr)_minmax(0,44fr)] lg:items-center lg:py-6 lg:pl-6 ${card}`}>
      <ProjectTour title="Scribe" tour={SCRIBE_TOUR} className="w-full" frameClassName="border-b border-white/8 lg:rounded-xl lg:border" sizes="(min-width: 1024px) 700px, 100vw" />
      <div className="p-4 md:p-6 lg:py-0 xl:px-8">
        <div className="flex items-center gap-3">
          <Image src="/builds/scribe/app-icon.png" alt="" width={44} height={44} className="size-10 shrink-0 rounded-xl ring-1 ring-white/10 md:size-11" />
          <div className="min-w-0">
            <time dateTime={SCRIBE_NEWS.date} className="font-mono text-xs text-slate-400">
              {formatPostDate(SCRIBE_NEWS.date)}
            </time>
            <h5 id="scribe-news-title" className="text-xl leading-snug font-bold tracking-tight text-slate-50 md:text-2xl">
              {SCRIBE_NEWS.title}
            </h5>
          </div>
        </div>
        <p className="mt-3 text-sm leading-relaxed text-pretty text-slate-200 md:text-base">{SCRIBE_NEWS.line}</p>
        <ul className="mt-4 grid gap-3.5 sm:grid-cols-2 sm:gap-x-6 sm:gap-y-4">
          {SCRIBE_NEWS.features.map(({ icon, title, detail }) => {
            const Icon = ICONS[icon]
            return (
              <li key={title} className="flex gap-3">
                <Icon aria-hidden className="mt-0.5 size-4.5 shrink-0 text-cyan-300" />
                <div className="min-w-0">
                  <p className="text-[0.95rem] leading-snug font-semibold text-slate-50">{title}</p>
                  <p className="mt-0.5 text-[13px] leading-snug text-pretty text-muted-blue md:text-sm md:leading-normal">{detail}</p>
                </div>
              </li>
            )
          })}
        </ul>
        <IntentLink
          href={SCRIBE_NEWS.href}
          className="mt-5 inline-flex min-h-11 items-center gap-1.5 rounded-md text-sm font-semibold text-cyan-300 transition-colors hover:text-cyan-200 focus-visible:focus-ring md:mt-6 md:text-base"
        >
          {SCRIBE_NEWS.action}
          <FiArrowRight className="size-4" aria-hidden />
        </IntentLink>
      </div>
    </article>
  )
}
