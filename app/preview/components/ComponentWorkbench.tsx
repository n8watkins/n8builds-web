'use client'

import { useSyncExternalStore, type ReactNode } from 'react'
import { LuArrowLeft, LuArrowRight, LuArrowUpRight } from 'react-icons/lu'

export type Example = {
  id: string
  name: string
  code: string
  description: string
  demo: ReactNode
  flush?: boolean
}

const codeRoot = 'https://github.com/n8watkins/n8builds-web/blob/main/'
const jump = 'inline-flex size-10 items-center justify-center rounded-lg border border-white/10 text-slate-300 hover:border-cyan-300/40 hover:text-cyan-200 focus-visible:outline-2 focus-visible:outline-cyan-300'

function subscribeToHash(notify: () => void) {
  window.addEventListener('hashchange', notify)
  return () => window.removeEventListener('hashchange', notify)
}

function getHash() {
  return window.location.hash.slice(1)
}

function getServerHash() {
  return ''
}

export default function ComponentWorkbench({ examples, defaultId }: { examples: Example[]; defaultId: string }) {
  const hash = useSyncExternalStore(subscribeToHash, getHash, getServerHash)
  const found = examples.findIndex(({ id }) => id === hash)
  const fallback = examples.findIndex(({ id }) => id === defaultId)
  const index = found < 0 ? Math.max(0, fallback) : found
  const selected = examples[index]
  if (!selected) return null

  const previous = examples[(index + examples.length - 1) % examples.length]
  const next = examples[(index + 1) % examples.length]

  return (
    <div className="mt-5 grid items-start gap-3 md:grid-cols-[12rem_minmax(0,1fr)] md:gap-5">
      <label className="grid gap-1.5 text-xs font-semibold text-slate-300 md:hidden">
        Browse components
        <select
          className="min-h-11 w-full rounded-lg border border-white/15 bg-[#0b1524] px-3 text-sm text-slate-100 scheme-dark focus-visible:outline-2 focus-visible:outline-cyan-300"
          value={selected.id}
          onChange={(event) => { window.location.hash = event.target.value }}
        >
          {examples.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
        </select>
      </label>

      <nav aria-label="Component examples" className="hidden rounded-xl border border-white/10 bg-white/2 p-2 md:sticky md:top-24 md:block">
        <p className="px-3 pt-2 pb-1 text-xs font-semibold tracking-wider text-[#9cadc5] uppercase">Browse demos</p>
        <ul>
          {examples.map(({ id, name }) => (
            <li key={id}>
              <a
                href={`#${id}`}
                aria-current={selected.id === id ? 'true' : undefined}
                className="block rounded-lg px-3 py-2 text-sm leading-6 text-slate-300 hover:bg-white/5 hover:text-white focus-visible:outline-2 focus-visible:outline-cyan-300 aria-[current=true]:bg-cyan-300/10 aria-[current=true]:font-semibold aria-[current=true]:text-cyan-200"
              >
                {name}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <section aria-labelledby="example-title" className="min-w-0 rounded-xl border border-white/10 bg-white/2" data-component={selected.id}>
        <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-white/10 px-3 py-3 sm:px-5">
          <div>
            <p className="text-xs font-medium tabular-nums text-[#9cadc5]">{index + 1} of {examples.length}</p>
            <h2 id="example-title" aria-live="polite" className="text-lg font-bold text-slate-50 sm:text-xl">{selected.name}</h2>
          </div>
          <div className="flex items-center gap-2">
            <a
              href={`${codeRoot}${selected.code}`}
              target="_blank"
              rel="noopener noreferrer"
              className="mr-1 inline-flex min-h-10 items-center gap-1 rounded px-1 text-sm font-semibold text-slate-300 hover:text-cyan-200 focus-visible:outline-2 focus-visible:outline-cyan-300"
            >
              Code <LuArrowUpRight aria-hidden="true" />
              <span className="sr-only"> for {selected.name} on GitHub (opens in a new tab)</span>
            </a>
            <a className={jump} href={`#${previous.id}`} aria-label="Previous example"><LuArrowLeft aria-hidden="true" /></a>
            <a className={jump} href={`#${next.id}`} aria-label="Next example"><LuArrowRight aria-hidden="true" /></a>
          </div>
        </header>
        {/* Keep the navigation mounted; only the selected live demo and its effects run. */}
        <div
          key={selected.id}
          className={`relative grid min-w-0 bg-[#050812] ${selected.flush ? '' : 'min-h-48 place-items-center px-1 py-6 sm:px-5 sm:py-8'}`}
        >
          {selected.demo}
        </div>
        <p className="border-t border-white/10 px-3 py-3 text-sm leading-relaxed text-[#9cadc5] sm:px-5">{selected.description}</p>
      </section>
    </div>
  )
}
