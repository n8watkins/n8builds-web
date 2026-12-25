import Image from 'next/image'
import Link from '@/components/ui/IntentLink'
import { FiArrowUpRight } from 'react-icons/fi'
import { ReleaseBadge } from '@/components/log/ReleaseBadge'
import type { LogRowData } from '@/lib/log-row'

// One compact row of the build log, drawn from its data (lib/log-row.ts): the
// build's icon (the same frame for every row, release or not), a mono line
// (the build's name, or on a build's own page the date) with a "Release" badge
// on releases, the title, and the date. The homepage's build log strip
// (components/sections/BuildLogMonths.tsx, in the browser too, for a month
// loaded on demand) and each build page's build log (components/log/LogRow.tsx
// on the server) share it, so the two read as one log. It imports nothing
// from the log's fetchers, so the browser can draw it.

export default function LogRowView({
  row: entry,
  showBuild = true,
  twoLines = false,
}: {
  row: LogRowData
  /**
   * The strip names the build and links the row to its part of the full log.
   * Off on a build's own page: the name would repeat on every row, so the
   * mono line carries the date, and the row opens the entry itself on GitHub
   * when it has a link.
   */
  showBuild?: boolean
  /**
   * Exactly two lines under the mono line, whatever the entry (the homepage's
   * latest updates, owner 2026-11-09; round 8: one line each, always), so
   * rows that move on, and the months, keep one height: the title on one line,
   * and one line of what's in it under it, kept (empty) when there is none.
   * The mono line never wraps either.
   */
  twoLines?: boolean
}) {
  const { name, icon, href, line: more } = entry
  const version = entry.kind === 'release' ? /^Shipped (v\S+)$/.exec(entry.title)?.[1] : undefined
  const external = !!href && /^https?:/.test(href)
  const row = 'group relative flex items-start gap-3 rounded-xl px-2 py-2 transition-colors hover:bg-white/[0.04] sm:gap-3.5'

  const content = (
    <>
      {icon ? (
        <Image
          src={icon}
          alt=""
          width={32}
          height={32}
          unoptimized={icon.endsWith('.svg')}
          className="mt-0.5 h-8 w-8 shrink-0 rounded-lg ring-1 ring-white/10 sm:mt-0"
        />
      ) : (
        <span aria-hidden className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/6 font-mono text-xs text-slate-300">
          {name.charAt(0)}
        </span>
      )}
      <div className="min-w-0 flex-1">
        <p className={`font-mono text-[0.7rem] font-semibold tracking-wider text-slate-400 uppercase ${twoLines ? 'truncate' : ''}`}>
          {showBuild ? name : <time dateTime={entry.date}>{entry.dayLabel}</time>}
          {entry.kind === 'release' && (
            <>
              {' '}
              <ReleaseBadge />
            </>
          )}
          {/* Phones: the strip's date rides on this line, so the title gets the width. */}
          {showBuild && (
            <span className="font-normal text-slate-475 sm:hidden">
              {' '}
              <span aria-hidden>/</span> <span className="text-slate-450">{entry.dayLabel}</span>
            </span>
          )}
        </p>
        <div className={twoLines ? 'h-11 overflow-hidden' : undefined} data-row-text={twoLines ? '' : undefined}>
          <p className={`${twoLines ? 'line-clamp-1' : 'line-clamp-2'} text-base leading-snug font-semibold text-slate-100 transition-colors group-hover:text-cyan-100`}>
            {version ? (
              <>
                {/* leading-none: the other font would make this line taller, and push the detail line out of its room. */}
                Shipped <span className="font-mono text-[0.92em] leading-none text-cyan-300">{version}</span>
              </>
            ) : (
              entry.title
            )}
            {external && <span className="sr-only"> (opens in a new tab)</span>}
          </p>
          {more ? (
            <p className={`mt-0.5 ${twoLines ? 'line-clamp-1' : 'line-clamp-2'} text-sm leading-snug text-muted-blue`}>{more}</p>
          ) : twoLines ? (
            // The detail line's room, kept when there is nothing to say.
            <p aria-hidden="true" className="mt-0.5 text-sm leading-snug" data-row-empty>
              {' '}
            </p>
          ) : null}
          {/* The site's own note under a release (a build page's log; the two-line strip has no room). */}
          {entry.aside && !twoLines ? (
            <p className="mt-1 text-xs leading-snug text-slate-400 italic" data-row-aside>
              {entry.aside}
            </p>
          ) : null}
        </div>
      </div>
      {showBuild ? (
        <time
          dateTime={entry.date}
          className="hidden shrink-0 self-start pt-0.5 font-mono text-[0.7rem] tracking-wider text-slate-450 uppercase sm:block"
        >
          {entry.dayLabel}
        </time>
      ) : external ? (
        <FiArrowUpRight
          aria-hidden
          className="mt-0.5 h-4 w-4 shrink-0 text-slate-475 transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-cyan-300"
        />
      ) : null}
    </>
  )

  // The whole row is the link: it opens this build's part of the full log, or
  // the entry itself, named by what it shows (the build or date, the title).
  return href ? (
    <Link
      href={href}
      data-kind={entry.kind}
      {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
      className={`${row} focus-visible:outline-2 focus-visible:outline-cyan-300`}
    >
      {/* new-tab-hint: from children (content says it when external) */}
      {content}
    </Link>
  ) : (
    <div data-kind={entry.kind} className={row}>
      {content}
    </div>
  )
}
