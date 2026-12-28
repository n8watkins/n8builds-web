import type { ReactNode, RefObject } from 'react'
import { LuArrowUpRight, LuLink, LuPin, LuRotateCcw } from 'react-icons/lu'
import type { Values } from '@/lib/kit/address'
import Controls from './Controls'
import type { KitExample } from './types'
import { plain } from './ui'
import styles from './Library.module.css'

/** One example at work: its stage, what it does, its variations, and the owner's take on it where there is one. */
export default function Workbench({
  example,
  values,
  run,
  slots,
  codeBase,
  title,
  pinned,
  take,
  onSet,
  onReset,
  onReplay,
  onCopy,
  onPin,
}: {
  example: KitExample
  values: Values
  run: number
  slots: Readonly<Record<string, ReactNode>>
  codeBase: string
  title: RefObject<HTMLHeadingElement | null>
  pinned: boolean
  /** Under the variations: the notes panel (YourTake), on the unlisted library only. */
  take?: ReactNode
  onSet: (key: string, value: string) => void
  onReset: () => void
  onReplay: () => void
  onCopy: () => void
  onPin: () => void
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

        {take}
      </div>
    </div>
  )
}
