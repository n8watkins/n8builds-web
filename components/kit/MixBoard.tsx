import { useState, type ReactNode, type RefObject } from 'react'
import { LuLink, LuRotateCcw } from 'react-icons/lu'
import { exampleHash, readValues, type Values } from '@/lib/kit/address'
import type { KitExample } from './types'
import { inPage, plain } from './ui'
import styles from './Library.module.css'

export type Pin = { id: string; values: Values }

/** Every pinned example, each with its own settings, running together on one board. */
export default function MixBoard({
  pins,
  examples,
  slots,
  title,
  onCopy,
  onChange,
  onOpen,
}: {
  pins: Pin[]
  examples: readonly KitExample[]
  slots: Readonly<Record<string, ReactNode>>
  title: RefObject<HTMLHeadingElement | null>
  onCopy: () => void
  onChange: (pins: Pin[]) => void
  onOpen: (hash: string) => void
}) {
  const [run, setRun] = useState(0)
  return (
    <div className={styles.mix}>
      <header className="flex min-h-11 flex-wrap items-center justify-between gap-x-4">
        <h1 ref={title} tabIndex={-1} className="text-2xl font-extrabold tracking-tight text-slate-50 focus:outline-none">
          Your mix
        </h1>
        {pins.length > 0 && (
          <div className="-mr-2 flex items-center gap-1">
            <button type="button" onClick={onCopy} className={plain}>
              <LuLink aria-hidden="true" className="size-4" />
              Copy link
            </button>
            <button type="button" onClick={() => setRun((r) => r + 1)} className={`${plain} text-slate-200`}>
              <LuRotateCcw aria-hidden="true" className="size-4" />
              Replay
            </button>
          </div>
        )}
      </header>
      <p className="mt-1 max-w-prose text-sm leading-relaxed text-pretty text-muted-blue">
        {pins.length
          ? 'Each example as you pinned it, together. Pick a name to change its variations.'
          : 'Nothing pinned yet. Open an example and press Add to mix to try it here beside others.'}
      </p>
      <ul className={styles.board}>
        {pins.flatMap((pin) => {
          const example = examples.find((e) => e.id === pin.id)
          if (!example) return []
          const hash = exampleHash(example, pin.values)
          return (
            <li key={pin.id} className={styles.card} data-kit-stage={pin.id}>
              <div className={`${styles.stage} ${example.flush ? styles.flush : ''} ${example.wide ? styles.wide : ''}`}>
                <example.Stage
                  values={pin.values}
                  run={run}
                  slots={slots}
                  set={(key, value) =>
                    onChange(pins.map((p) => (p.id === pin.id ? { ...p, values: readValues(example.controls, new URLSearchParams({ ...p.values, [key]: value })) } : p)))
                  }
                />
              </div>
              <div className={styles.foot}>
                <a href={hash} onClick={inPage(() => onOpen(hash))} className={`${plain} mr-auto text-slate-100 underline decoration-white/25 underline-offset-4`}>
                  {example.name}
                </a>
                <button type="button" onClick={() => onChange(pins.filter((p) => p.id !== pin.id))} className={plain}>
                  Remove<span className="sr-only"> {example.name} from the mix</span>
                </button>
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
