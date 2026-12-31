import Image from 'next/image'
import { FiArrowRight, FiArrowUpRight, FiFile, FiMic, FiMonitor, FiVolume2 } from 'react-icons/fi'
import LabSubheader from '@/components/sections/LabSubheader'
import UpdateClip from '@/components/sections/UpdateClip'
import IntentLink from '@/components/ui/IntentLink'
import { MegaphoneIcon } from '@/components/ui/PartIcons'
import Reveal from '@/components/ui/Reveal'
import { newestUpdates, SCRIBE_NEWS, type ScribeNewsIcon, type SiteUpdate } from '@/data/updates'
import { formatPostDate } from '@/lib/blog-utils'
import { media } from '@/lib/media'

/**
 * "Recent updates" (owner, 2026-12-27): the newest games and projects, right above the build log.
 * The build log lists every change by itself; this is the short list of what is new to try, written
 * by hand in data/updates.ts.
 *
 * Since 2026-12-30 the games move as they do on n8games, and what is new in Scribe is under them, in
 * one low, wide card with no picture of its own (owner: "a smaller wider card").
 *
 * The newest three: from 768px a card each, side by side. On a phone the first is a whole card and
 * the others a row each under it. The whole card or row is the link.
 */
export default function RecentUpdates() {
  const list = newestUpdates()
  if (list.length === 0) return null

  return (
    <section id="updates" aria-labelledby="updates-heading" className="lab-accent-updates lab-part-wash relative z-10 pt-2 pb-10 md:pt-4 md:pb-12 tight:pb-4">
      <div className="mx-auto max-w-site px-5 sm:px-8">
        <Reveal>
          <LabSubheader id="updates-heading" title="Recent updates" icon={<MegaphoneIcon />} />
          <h4 className={partTitle}>{list.every((update) => update.kind === 'New game') ? 'New games' : 'New to try'}</h4>
          <ul className="mt-3 grid gap-2.5 md:mt-4 md:grid-cols-3 md:gap-4 lg:gap-5">
            {list.map((update, i) => (
              <li key={update.slug}>
                <UpdateCard update={update} lead={i === 0} />
              </li>
            ))}
          </ul>
        </Reveal>
        <Reveal className="mt-8 md:mt-10 tight:mt-5">
          <h4 className={partTitle}>New in Scribe</h4>
          <ScribeNews />
        </Reveal>
      </div>
    </section>
  )
}

const partTitle = 'text-lg font-bold tracking-tight text-slate-100 md:text-xl'

const card =
  'group rounded-2xl border border-white/8 bg-white/2 transition-[border-color,background-color,translate] duration-200 hover:-translate-y-0.5 hover:border-cyan-400/30 hover:bg-white/4 motion-reduce:hover:translate-y-0'

function UpdateCard({ update, lead }: { update: SiteUpdate; lead: boolean }) {
  const away = !update.href.startsWith('/')
  const className = `flex h-full overflow-hidden focus-visible:focus-ring md:flex-col ${card} ${lead ? 'flex-col' : 'items-start gap-3 p-2.5 md:gap-0 md:p-0'}`
  const inside = (
    <>
      <span className={`relative block shrink-0 overflow-hidden md:aspect-[16/10] md:w-full md:rounded-none ${lead ? 'aspect-[16/10] w-full' : 'aspect-[4/3] w-28 rounded-lg xs:w-32'}`}>
        <Image
          src={update.clip === undefined ? update.image : media(`/updates/${update.slug}.webp`)}
          // The clip over its first frame says what is shown.
          alt={update.clip === undefined ? update.alt : ''}
          fill
          sizes={`(min-width: 1280px) 420px, (min-width: 768px) 33vw, ${lead ? '100vw' : '128px'}`}
          className="object-cover"
        />
        {update.clip !== undefined && (
          <UpdateClip
            label={update.clip}
            files={{
              webm: media(`/updates/${update.slug}.webm`),
              mp4: media(`/updates/${update.slug}.mp4`),
              phone: media(`/updates/${update.slug}-phone.mp4`),
            }}
          />
        )}
      </span>
      <span className={`flex min-w-0 flex-1 flex-col md:w-full md:p-4 lg:p-5 ${lead ? 'p-4' : ''}`}>
        <time dateTime={update.date} className="font-mono text-xs text-slate-400">
          {formatPostDate(update.date)}
        </time>
        <h5
          className={`leading-snug font-bold tracking-tight text-slate-50 transition-colors group-hover:text-cyan-100 md:mt-1.5 md:text-lg lg:text-xl ${
            lead ? 'mt-1 text-xl' : 'mt-0.5 text-base'
          }`}
        >
          {update.title}
        </h5>
        <span className={`leading-snug text-pretty text-muted-blue md:mt-1.5 md:text-sm md:leading-relaxed ${lead ? 'mt-1.5 text-sm' : 'mt-1 text-[13px]'}`}>{update.line}</span>
        {/* Pushed to the card's foot, so the three line up. */}
        <span className={`inline-flex items-center gap-1.5 font-semibold text-cyan-300 transition-colors group-hover:text-cyan-200 md:mt-auto md:pt-4 md:text-sm ${lead ? 'mt-3 text-sm' : 'mt-1.5 text-[13px]'}`}>
          {update.action}
          {away && <FiArrowUpRight className="size-4" aria-hidden />}
        </span>
      </span>
    </>
  )

  return away ? (
    <a href={update.href} target="_blank" rel="noopener noreferrer" className={className}>
      {inside}
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  ) : (
    <IntentLink href={update.href} className={className}>
      {inside}
    </IntentLink>
  )
}

const ICONS: Record<ScribeNewsIcon, typeof FiMic> = { voice: FiVolume2, native: FiMonitor, file: FiFile, quiet: FiMic }

/** One low, wide card: what Scribe is and the way to its page on top, what is new in a row under it. */
function ScribeNews() {
  return (
    <article aria-labelledby="scribe-news-title" className={`relative mt-3 grid gap-4 p-4 md:mt-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-x-8 lg:p-5 ${card}`}>
      <div className="flex items-start gap-3 lg:items-center lg:gap-4">
        <Image src="/builds/scribe/app-icon.png" alt="" width={48} height={48} className="size-10 shrink-0 rounded-xl ring-1 ring-white/10 lg:size-12" />
        <div className="min-w-0">
          <div className="flex flex-wrap items-baseline gap-x-3">
            <h5 id="scribe-news-title" className="text-lg leading-snug font-bold tracking-tight text-slate-50 transition-colors group-hover:text-cyan-100 lg:text-xl">
              {SCRIBE_NEWS.title}
            </h5>
            <time dateTime={SCRIBE_NEWS.date} className="font-mono text-xs text-slate-400">
              {formatPostDate(SCRIBE_NEWS.date)}
            </time>
          </div>
          <p className="mt-0.5 text-[13px] leading-snug text-pretty text-muted-blue md:text-sm">{SCRIBE_NEWS.line}</p>
        </div>
      </div>
      <ul className="grid gap-x-6 gap-y-3 border-t border-white/8 pt-4 sm:grid-cols-2 lg:col-span-2 lg:row-start-2 lg:grid-cols-4">
        {SCRIBE_NEWS.features.map(({ icon, title, detail }) => {
          const Icon = ICONS[icon]
          return (
            <li key={title} className="flex gap-2.5">
              <Icon aria-hidden className="mt-0.5 size-4 shrink-0 text-cyan-300" />
              <div className="min-w-0">
                <p className="text-sm leading-snug font-semibold text-slate-50">{title}</p>
                <p className="mt-0.5 text-[13px] leading-snug text-pretty text-muted-blue">{detail}</p>
              </div>
            </li>
          )
        })}
      </ul>
      {/* Covers the whole card, so a tap anywhere on it opens Scribe's page. */}
      <IntentLink
        href={SCRIBE_NEWS.href}
        className="inline-flex items-center gap-1.5 justify-self-start text-sm font-semibold text-cyan-300 transition-colors group-hover:text-cyan-200 after:absolute after:inset-0 after:rounded-2xl after:content-[''] focus-visible:outline-none focus-visible:after:focus-ring lg:col-start-2 lg:row-start-1"
      >
        {SCRIBE_NEWS.action}
        <FiArrowRight className="size-4" aria-hidden />
      </IntentLink>
    </article>
  )
}
