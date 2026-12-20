import type { ReactNode } from 'react'
import { FiArrowUpRight, FiGithub } from 'react-icons/fi'
import type { BuildFacts } from '@/components/builds/BuildSidebar'
import { TECH, TechGlyph } from '@/lib/tech-icons'
import { THEME } from './theme'

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0 py-4 lg:px-6 lg:first:pl-0 lg:last:pr-0">
      <dt className={`font-mono text-[0.7rem] tracking-[0.16em] uppercase ${THEME.quiet}`}>{label}</dt>
      <dd className="mt-1.5 text-[0.95rem] text-scribe-paper">{children}</dd>
    </div>
  )
}

/**
 * Scribe at a glance, just under its promise (owner, 2026-12-20: bring back
 * the live page's facts "in context near the top", not a sidebar or a page of
 * their own): what it is, its stack's marks, its license, its version and when
 * it last shipped, and its source. The same facts as the live page's sidebar
 * (lib/build-facts.ts), so the two can never disagree, in this page's calm look:
 * one row between hairlines, two columns on a phone.
 */
export default function AtAGlance({ facts }: { facts: BuildFacts }) {
  return (
    <section aria-label={`${facts.name} at a glance`} className={`mx-auto max-w-5xl border-y ${THEME.line}`} data-at-a-glance>
      <dl className="grid grid-cols-2 gap-x-6 sm:grid-cols-3 lg:grid-cols-5 lg:gap-x-0 lg:divide-x lg:divide-scribe-paper/12">
        <Fact label="What it is">
          {facts.category}
          {facts.status ? <span className={THEME.quiet}>, {facts.status}</span> : null}
        </Fact>
        {facts.tech.length > 0 ? (
          <Fact label="Stack">
            <ul aria-label={`${facts.name}'s stack`} className="flex flex-wrap items-center gap-2.5 pt-0.5">
              {facts.tech.map((t) => (
                <li key={t} title={TECH[t].label} className="flex">
                  <TechGlyph tech={t} className="h-[1.1rem] w-[1.1rem]" />
                  <span className="sr-only">{TECH[t].label}</span>
                </li>
              ))}
            </ul>
          </Fact>
        ) : null}
        {facts.license ? <Fact label="License">{facts.license}</Fact> : null}
        {facts.version || facts.lastShipped ? (
          <Fact label={facts.version ? 'Version' : 'Last shipped'}>
            {facts.version ? <span className="font-mono text-[0.9rem]">{facts.version}</span> : null}
            {facts.version && facts.lastShipped ? (
              <span className={`block text-sm ${THEME.quiet}`}>last shipped {facts.lastShipped}</span>
            ) : (
              facts.lastShipped
            )}
          </Fact>
        ) : null}
        {facts.repo ? (
          <Fact label="Source">
            <a
              href={facts.repo.href}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex max-w-full items-center gap-1.5 font-semibold text-scribe-accent transition-colors hover:text-scribe-paper"
            >
              <FiGithub aria-hidden className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{facts.repo.label}</span>
              <FiArrowUpRight aria-hidden className="h-3.5 w-3.5 shrink-0" />
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          </Fact>
        ) : null}
      </dl>
    </section>
  )
}
