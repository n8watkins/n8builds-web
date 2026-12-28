import type { Notes } from '@/lib/kit/notes'
import type { KitExample } from './types'
import { inPage } from './ui'
import styles from './Library.module.css'

/** One side's examples, each with the vote or note this browser has on it (none on the public library). */
export default function ExampleList({
  examples,
  current,
  notes,
  hashOf,
  onOpen,
}: {
  examples: readonly KitExample[]
  current: KitExample | null
  notes: Notes
  hashOf: (example: KitExample) => string
  onOpen: (example: KitExample) => void
}) {
  return (
    <nav aria-label="Examples">
      <ul className={styles.entries}>
        {examples.map((e) => (
          <li key={e.id}>
            <a
              href={hashOf(e)}
              aria-current={current?.id === e.id ? 'page' : undefined}
              onClick={inPage(() => onOpen(e))}
              className="flex min-h-11 items-center gap-2 rounded-lg px-3 text-[0.95rem] text-slate-300 transition-colors hover:bg-white/4 hover:text-white focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-cyan-300 aria-[current=page]:bg-cyan-400/10 aria-[current=page]:font-semibold aria-[current=page]:text-cyan-100"
            >
              <span className="min-w-0 truncate">{e.name}</span>
              {notes.has(e.id) && (
                <span className="ml-auto shrink-0 text-xs font-semibold text-cyan-300/80" title="You have a note on this">
                  {notes.get(e.id)!.vote || 'Note'}
                </span>
              )}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  )
}
