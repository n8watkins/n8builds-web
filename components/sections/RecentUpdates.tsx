import Image from 'next/image'
import { FiArrowUpRight } from 'react-icons/fi'
import LabSubheader from '@/components/sections/LabSubheader'
import IntentLink from '@/components/ui/IntentLink'
import { MegaphoneIcon } from '@/components/ui/PartIcons'
import Reveal from '@/components/ui/Reveal'
import { newestUpdates, type SiteUpdate } from '@/data/updates'
import { formatPostDate } from '@/lib/blog-utils'

/**
 * "Recent updates" (owner, 2026-12-27): the newest games and projects, right above the build log.
 * The build log lists every change by itself; this is the short list of what is new to try, written
 * by hand in data/updates.ts.
 *
 * From 768px, a card each, side by side. Below that, a row each with a small picture, as the
 * Notions' rows are on a phone, so three of them stay within one screen. The whole card or row is
 * the link.
 */
export default function RecentUpdates() {
  const list = newestUpdates()
  if (list.length === 0) return null

  return (
    <section id="updates" aria-labelledby="updates-heading" className="lab-accent-updates lab-part-wash relative z-10 pt-2 pb-10 md:pt-4 md:pb-12 tight:pb-4">
      <div className="mx-auto max-w-site px-5 sm:px-8">
        <Reveal>
          <LabSubheader id="updates-heading" title="Recent updates" icon={<MegaphoneIcon />} />
          <ul className="grid gap-2.5 md:grid-cols-3 md:gap-4 lg:gap-5">
            {list.map((update) => (
              <li key={update.slug}>
                <UpdateCard update={update} />
              </li>
            ))}
          </ul>
        </Reveal>
      </div>
    </section>
  )
}

const card =
  'group flex h-full items-start gap-3 rounded-xl border border-white/8 bg-white/2 p-2.5 transition-[border-color,background-color,translate] duration-200 hover:-translate-y-0.5 hover:border-cyan-400/30 hover:bg-white/4 focus-visible:focus-ring motion-reduce:hover:translate-y-0 md:flex-col md:gap-0 md:overflow-hidden md:rounded-2xl md:p-0'

function UpdateCard({ update }: { update: SiteUpdate }) {
  const away = !update.href.startsWith('/')
  const inside = (
    <>
      <span className="relative block aspect-[4/3] w-20 shrink-0 overflow-hidden rounded-lg ring-1 ring-white/8 xs:w-28 md:aspect-[16/10] md:w-full md:rounded-none md:ring-0">
        <Image
          src={update.image}
          alt={update.alt}
          fill
          sizes="(min-width: 1280px) 420px, (min-width: 768px) 33vw, 112px"
          className="object-cover transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
        />
      </span>
      <div className="flex min-w-0 flex-1 flex-col md:w-full md:p-4 lg:p-5">
        {/* No dot between the two: where the date wraps under the label, it would be left hanging. */}
        <span className="flex flex-wrap items-center gap-x-3 font-mono text-xs text-slate-400">
          <span className="font-semibold text-cyan-300">{update.kind}</span>
          <time dateTime={update.date}>{formatPostDate(update.date)}</time>
        </span>
        <h4 className="mt-0.5 text-base leading-snug font-bold tracking-tight text-slate-50 transition-colors group-hover:text-cyan-100 md:mt-1.5 md:text-lg lg:text-xl">
          {update.title}
        </h4>
        <p className="mt-1 text-[13px] leading-snug text-pretty text-muted-blue md:mt-1.5 md:text-sm md:leading-relaxed">{update.line}</p>
        {/* Said on every size; pushed to the card's foot, so the three line up. */}
        <span className="mt-1.5 inline-flex items-center gap-1.5 text-[13px] font-semibold text-cyan-300 transition-colors group-hover:text-cyan-200 md:mt-auto md:pt-4 md:text-sm">
          {update.action}
          {away && <FiArrowUpRight className="size-4" aria-hidden />}
        </span>
      </div>
    </>
  )

  return away ? (
    <a href={update.href} target="_blank" rel="noopener noreferrer" className={card}>
      {inside}
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  ) : (
    <IntentLink href={update.href} className={card}>
      {inside}
    </IntentLink>
  )
}
