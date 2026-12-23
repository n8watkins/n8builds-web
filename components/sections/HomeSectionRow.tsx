'use client'

import type { Part } from '@/components/sections/HomeSidebar'

/**
 * The sections as one centered row under the navbar, from 1280px. It comes in once the hero has gone
 * by, so the hero keeps its place right under the navbar. Sections only: the parts of The Lab and
 * Loadout are left to the page. app/globals.css adds the row's height to the page's
 * scroll-padding-top, so a jump lands below it.
 */
export default function HomeSectionRow({
  sections,
  current,
  shown,
  ready,
  go,
}: {
  sections: Part[]
  current?: string
  /** Once the hero has gone by. */
  shown: boolean
  /** The page's script is running and has found the sections. */
  ready: boolean
  go: (id: string) => (event: React.MouseEvent) => void
}) {
  return (
    <nav
      aria-label="Page sections"
      data-section-row=""
      data-ready={ready ? '' : undefined}
      data-icons-by-current=""
      inert={!shown}
      className={`fixed inset-x-0 top-[68px] z-40 hidden border-b border-white/8 bg-darkBlue/95 transition-[opacity,translate] duration-300 xl:block motion-reduce:transition-none ${
        shown ? 'opacity-100' : '-translate-y-2 opacity-0'
      }`}
    >
      <ul className="mx-auto flex h-11 w-fit items-center gap-1">
        {sections.map((s) => {
          const on = s.id === current
          return (
            <li key={s.id}>
              <a
                href={s.href ?? `#${s.id}`}
                onClick={s.href ? undefined : go(s.id)}
                aria-current={on ? 'location' : undefined}
                className={`flex h-8 items-center gap-2 rounded-lg px-3 text-[0.8125rem] font-semibold whitespace-nowrap ring-1 ring-inset transition-colors focus-visible:outline-2 focus-visible:outline-cyan-300 motion-reduce:transition-none ${
                  on ? 'bg-cyan-400/[0.07] text-cyan-200 ring-cyan-300/20' : 'text-slate-300 ring-transparent hover:text-white'
                }`}
              >
                {s.icon}
                {s.label}
              </a>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
