import Link from 'next/link'
import { FiArrowUpRight } from 'react-icons/fi'
import type { LogEntry } from '@/lib/build-log'
import { toLogRow } from '@/lib/log-row'
import { serifHeading } from './theme'

/**
 * The newest few entries of the build's log on Scribe's preview page, in its
 * own look (./theme.ts): a date, what shipped and a line of what is in it, between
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
        Build <em className="text-[#8EA2FF]">log.</em>
      </h2>
      <p className="mt-4 text-[0.95rem] text-[#9C988E]">What shipped to {name} lately, from its GitHub releases.</p>
      <ol className="mt-8 border-t border-[#ECE8DE]/12">
        {rows.map((row) => {
          const version = row.kind === 'release' ? /^Shipped (v\S+)$/.exec(row.title)?.[1] : undefined
          const body = (
            <>
              <time dateTime={row.date} className="font-mono text-xs tracking-wider text-[#9C988E] uppercase sm:pt-1">
                {row.dayLabel}
              </time>
              <span className="min-w-0">
                <span className="block text-base font-semibold text-[#ECE8DE]">
                  {version ? (
                    <>
                      Shipped <span className="font-mono text-[0.95em]">{version}</span>
                    </>
                  ) : (
                    row.title
                  )}
                </span>
                {row.line ? <span className="mt-1 line-clamp-2 block text-sm leading-relaxed text-[#B0ACA2]">{row.line}</span> : null}
                {row.aside ? <span className="mt-1 block text-sm text-[#9C988E] italic">{row.aside}</span> : null}
              </span>
            </>
          )
          const cls = 'grid gap-1 py-4 sm:grid-cols-[6rem_minmax(0,1fr)] sm:gap-6'
          return (
            <li key={row.id} className="border-b border-[#ECE8DE]/12">
              {row.href ? (
                <a href={row.href} target="_blank" rel="noopener noreferrer" className={`${cls} group transition-colors hover:bg-[#ECE8DE]/[0.02]`}>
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
        className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-[#ECE8DE] underline decoration-[#ECE8DE]/30 underline-offset-4 hover:text-[#8EA2FF]"
      >
        See all {entries.length} updates
        <FiArrowUpRight aria-hidden className="h-3.5 w-3.5" />
      </Link>
    </section>
  )
}
