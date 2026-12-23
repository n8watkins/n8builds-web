import type { ReactNode, RefObject } from 'react'
import { LuArrowUpRight, LuLink, LuPin, LuRotateCcw } from 'react-icons/lu'
import type { Values } from '@/lib/kit/address'
import { VOTES, type Note } from '@/lib/kit/notes'
import Controls from './Controls'
import type { KitExample } from './types'
import { plain } from './ui'
import styles from './Library.module.css'

/** One example at work: its stage, what it does, its variations and the visitor's take on it. */
export default function Workbench({
  example,
  values,
  run,
  slots,
  codeBase,
  title,
  pinned,
  note,
  loaded,
  persistent,
  onSet,
  onReset,
  onReplay,
  onCopy,
  onPin,
  onNote,
  onAllNotes,
}: {
  example: KitExample
  values: Values
  run: number
  slots: Readonly<Record<string, ReactNode>>
  codeBase: string
  title: RefObject<HTMLHeadingElement | null>
  pinned: boolean
  note: Note | undefined
  /** This browser's notes have been read. */
  loaded: boolean
  persistent: boolean
  onSet: (key: string, value: string) => void
  onReset: () => void
  onReplay: () => void
  onCopy: () => void
  onPin: () => void
  onNote: (patch: Partial<Note>) => void
  onAllNotes: () => void
}) {
  const code = example.code(values)
  return (
    <div className={styles.bench}>
      <h1 ref={title} tabIndex={-1} className={`${styles.name} font-extrabold tracking-tight text-slate-50 focus:outline-none`}>
        {example.name}
      </h1>

      <section className={styles.mount} aria-label={`${example.name}, running`} data-kit-stage={example.id}>
        <div key={example.id} className={`${styles.stage} ${example.flush ? styles.flush : ''} ${example.wide ? styles.wide : ''}`}>
          <example.Stage values={values} run={run} set={onSet} slots={slots} />
        </div>
        <div className={styles.foot}>
          <a href={`${codeBase}${code}`} target="_blank" rel="noopener noreferrer" title={code} className={`${plain} mr-auto`}>
            Code
            <LuArrowUpRight aria-hidden="true" className="size-3.5 shrink-0" />
            <span className="sr-only"> on GitHub (opens in a new tab)</span>
          </a>
          <button type="button" title="Copy link" onClick={onCopy} className={`${plain} ${styles.copy}`}>
            <LuLink aria-hidden="true" className="size-4 shrink-0" />
            <span className={styles.long}>Copy link</span>
          </button>
          <button type="button" onClick={onPin} data-pinned={pinned || undefined} className={`${plain} data-pinned:text-cyan-200`}>
            <LuPin aria-hidden="true" className="size-4 shrink-0" />
            {pinned ? (
              <span>
                Remove<span className={styles.long}> from mix</span>
              </span>
            ) : (
              'Add to mix'
            )}
          </button>
          <button type="button" onClick={onReplay} className={`${plain} text-slate-200`}>
            <LuRotateCcw aria-hidden="true" className="size-4" />
            Replay
          </button>
        </div>
      </section>

      <div className={styles.side}>
        <p className={`${styles.what} max-w-prose text-sm leading-relaxed text-pretty text-muted-blue`}>{example.what}</p>

        {example.controls.length > 0 && (
          <section aria-labelledby="kit-variations">
            <div className="flex items-center justify-between border-b border-white/8">
              <h2 id="kit-variations" className="text-base font-bold text-slate-50">
                Variations
              </h2>
              <button type="button" onClick={onReset} className={`${plain} -mr-2`}>
                Reset
              </button>
            </div>
            <Controls controls={example.controls} values={values} onChange={onSet} />
          </section>
        )}

        <section aria-labelledby="kit-take" data-kit-take="">
          <h2 id="kit-take" className="flex min-h-11 items-center text-base font-bold text-slate-50">
            Your take
          </h2>
          <div role="group" aria-label="Your take on it" className="grid grid-cols-3 gap-1.5">
            {VOTES.map((v) => (
              <button
                key={v}
                type="button"
                aria-pressed={note?.vote === v}
                onClick={() => onNote({ vote: note?.vote === v ? '' : v })}
                className="min-h-11 rounded-full border border-white/12 bg-white/4 px-2 text-sm font-semibold text-slate-300 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 aria-pressed:border-cyan-300/60 aria-pressed:bg-cyan-400/10 aria-pressed:text-cyan-100"
              >
                {v}
              </button>
            ))}
          </div>
          <textarea
            key={`${example.id}${loaded ? '' : '-loading'}`}
            defaultValue={note?.body ?? ''}
            onChange={(e) => onNote({ body: e.currentTarget.value })}
            maxLength={4000}
            rows={3}
            aria-label={`Your note on ${example.name}`}
            placeholder="What works? What would you change?"
            // 16px below the desktop size: iOS zooms the page in on anything smaller.
            className="mt-3 block w-full resize-y rounded-xl border border-white/12 bg-white/3 p-3 text-base text-slate-200 placeholder:text-slate-450 focus-visible:border-cyan-300/50 focus-visible:outline-2 focus-visible:outline-cyan-300 lg:text-sm"
          />
          <div className="mt-1 flex flex-wrap items-center justify-between gap-x-3">
            <span className="text-xs text-slate-450">{persistent ? 'Saved in this browser only' : 'Kept in this tab only. Copy your notes before you leave.'}</span>
            <button type="button" onClick={onAllNotes} className={`${plain} -mr-2`}>
              All notes
            </button>
          </div>
        </section>
      </div>
    </div>
  )
}
