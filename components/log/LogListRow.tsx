import Image from 'next/image'
import Link from '@/components/ui/IntentLink'
import type { LogEntry } from '@/lib/build-log'

// One entry of the wide build log list (round 4, owner, 2026-12-21: the list "is not taking up the full
// width that I want"). From 1024px its parts sit side by side in columns that line up down the list: the
// build, what changed, what else happened that day, the date. An entry with nothing more to say gives its
// title both middle columns. From 640px the last two parts of the text stack; a phone stacks all of it.

type Props = {
  entry: LogEntry
  build?: { name: string; href: string; icon?: string }
  /** The date in full, for its tooltip. */
  fullDate: string
}

/**
 * What an entry says past its title: its own note, else a release's first patch note, else the site's
 * aside; else the day's next strongest changes, one a line. And how many changes are left unnamed.
 */
function moreOf(entry: LogEntry): { lines: string[]; left: number } {
  const note = entry.detail ?? entry.notes?.[0]?.text ?? entry.aside
  if (note && note.trim() !== entry.title.trim()) return { lines: [note], left: entry.more }
  const also = entry.also ?? []
  return { lines: also, left: Math.max(entry.more - also.length, 0) }
}

export default function LogListRow({ entry, build, fullDate }: Props) {
  const version = entry.kind === 'release' ? /^Shipped (v\S+)$/.exec(entry.title)?.[1] : undefined
  const { lines, left } = moreOf(entry)
  const more = lines.length > 0 || left > 0
  return (
    <Link
      href={build?.href ?? '/builds'}
      className="group grid grid-cols-[1.5rem_minmax(0,1fr)_auto] gap-x-3 rounded-lg py-3.5 transition-colors hover:bg-white/4 focus-visible:outline-2 focus-visible:outline-cyan-300 sm:grid-cols-[1.5rem_8.5rem_minmax(0,1fr)_3.5rem] lg:grid-cols-[1.5rem_8.5rem_minmax(0,10fr)_minmax(0,11fr)_3.5rem] lg:gap-x-5"
    >
      {build?.icon ? (
        <Image src={build.icon} alt="" width={24} height={24} unoptimized={build.icon.endsWith('.svg')} className="col-start-1 row-start-1 h-6 w-6 rounded-[6px]" />
      ) : (
        <span aria-hidden="true" className="col-start-1 row-start-1 h-6 w-6 rounded-[6px] bg-white/8" />
      )}
      <span className="col-start-2 row-start-1 flex min-w-0 items-center self-start leading-6 lg:-ml-2">
        <span className="truncate text-sm font-semibold text-slate-300">{build?.name ?? entry.build}</span>
        <span className="sr-only">: </span>
      </span>
      <time
        dateTime={entry.day}
        title={fullDate}
        className="col-start-3 row-start-1 text-right font-mono text-xs leading-6 text-slate-400 sm:col-start-4 lg:col-start-5"
      >
        {entry.dayLabel}
      </time>
      <span
        className={`col-span-2 col-start-2 row-start-2 min-w-0 sm:col-span-1 sm:col-start-3 sm:row-start-1 ${more ? '' : 'lg:col-span-2'}`}
      >
        <span className="line-clamp-3 text-[0.95rem] leading-6 font-medium text-slate-100 group-hover:text-cyan-50" data-entry-title>
          {version ? (
            <>
              Shipped <span className="font-mono text-[0.9em] text-cyan-300">{version}</span>
            </>
          ) : (
            entry.title
          )}
          {entry.kind === 'release' && (
            <span className="ml-2 inline-block rounded-full border border-cyan-400/30 bg-cyan-400/10 px-1.5 align-[0.1em] font-mono text-[0.6rem] leading-4 font-bold tracking-wider text-cyan-300 uppercase">
              Release
            </span>
          )}
        </span>
      </span>
      {more && (
        <span className="col-span-2 col-start-2 row-start-3 mt-1 grid min-w-0 gap-1 text-sm leading-5 text-muted-blue sm:col-span-1 sm:col-start-3 sm:row-start-2 lg:col-start-4 lg:row-start-1 lg:mt-0.5">
          {lines.map((line) => (
            // More than one: each hangs from a dot, so where one ends and the next starts is plain.
            <span key={line} className={lines.length > 1 ? 'relative pl-3 before:absolute before:top-2 before:left-0 before:h-1 before:w-1 before:rounded-full before:bg-slate-475' : ''}>
              <span className="line-clamp-2" data-entry-more>
                {line}
              </span>
            </span>
          ))}
          {left > 0 && (
            <span className={`block text-slate-450 ${lines.length > 1 ? 'pl-3' : ''}`}>
              {lines.length ? 'and ' : ''}
              {left} more {left === 1 ? 'change' : 'changes'}
            </span>
          )}
        </span>
      )}
    </Link>
  )
}
