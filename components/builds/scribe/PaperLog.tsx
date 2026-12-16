import Link from 'next/link'
import { FiArrowUpRight } from 'react-icons/fi'
import type { LogEntry } from '@/lib/build-log'
import { toLogRow } from '@/lib/log-row'
import { serifHeading } from './paper'

/**
 * The newest few entries of the build's log on Scribe's preview page, in its
 * paper look: a date, what shipped and a line of what is in it, between
 * hairlines, then a link to the whole log on /builds. The same data as every
 * build log on the site (lib/build-log.ts, lib/log-row.ts).
 */
export default function PaperLog({ name, slug, entries, shown = 5 }: { name: string; slug: string; entries: LogEntry[]; shown?: number }) {
  if (entries.length === 0) return null
  const rows = [...entries]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, shown)
    .map((e) => toLogRow(e, false))
  return (
    <section aria-labelledby="paper-log-heading" data-paper-log>
      <h2 id="paper-log-heading" className={`${serifHeading} text-[2.6rem] leading-none sm:text-6xl`}>
        Build <em className="text-[#2747C9]">log.</em>
      </h2>
      <p className="mt-4 text-[0.95rem] text-[#6B675E]">What shipped to {name} lately, from its GitHub releases.</p>
      <ol className="mt-8 border-t border-[#18191D]/12">
        {rows.map((row) => {
          const version = row.kind === 'release' ? /^Shipped (v\S+)$/.exec(row.title)?.[1] : undefined
          const body = (
            <>
              <time dateTime={row.date} className="font-mono text-xs tracking-wider text-[#6B675E] uppercase sm:pt-1">
                {row.dayLabel}
              </time>
              <span className="min-w-0">
                <span className="block text-base font-semibold text-[#18191D]">
                  {version ? (
                    <>
                      Shipped <span className="font-mono text-[0.95em]">{version}</span>
                    </>
                  ) : (
                    row.title
                  )}
                </span>
                {row.line ? <span className="mt-1 line-clamp-2 block text-sm leading-relaxed text-[#5E5A52]">{row.line}</span> : null}
                {row.aside ? <span className="mt-1 block text-sm text-[#6B675E] italic">{row.aside}</span> : null}
              </span>
            </>
          )
          const cls = 'grid gap-1 py-4 sm:grid-cols-[6rem_minmax(0,1fr)] sm:gap-6'
          return (
            <li key={row.id} className="border-b border-[#18191D]/12">
              {row.href ? (
                <a href={row.href} target="_blank" rel="noopener noreferrer" className={`${cls} group transition-colors hover:bg-[#18191D]/[0.02]`}>
                  {body}
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              ) : (
                <div className={cls}>{body}</div>
              )}
            </li>
          )
        })}
      </ol>
      <Link
        href={`/builds?build=${slug}#activity`}
        className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-[#18191D] underline decoration-[#18191D]/30 underline-offset-4 hover:text-[#2747C9]"
      >
        See all {entries.length} updates
        <FiArrowUpRight aria-hidden className="h-3.5 w-3.5" />
      </Link>
    </section>
  )
}
