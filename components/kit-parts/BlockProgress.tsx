import { useId, type CSSProperties } from 'react'
import { LuCheck } from 'react-icons/lu'
import styles from './BlockProgress.module.css'

const COLUMNS = 20
const ROWS = 5

/** How many of the 100 blocks are lit in each column, filled from the bottom of the first one. */
export function columnFill(percent: number): number[] {
  const blocks = Math.min(100, Math.max(0, Math.floor(percent) || 0))
  return Array.from({ length: COLUMNS }, (_, i) => Math.min(ROWS, Math.max(0, blocks - i * ROWS)))
}

/**
 * Progress that is known, in the build log's stacked blocks: a hundred of them, so each block is
 * one percent. The column being filled is the bright one. For a wait of unknown length use Sending.
 */
export default function BlockProgress({ percent, label, done }: { percent: number; label: string; done: string }) {
  const id = useId()
  const columns = columnFill(percent)
  const now = columns.reduce((a, b) => a + b, 0)
  const full = now === 100
  const edge = columns.findLastIndex((n) => n > 0)
  return (
    <div data-block-progress="" className={styles.room}>
      <div className={styles.progress}>
        <div className="mb-3 flex items-baseline justify-between gap-4">
          <span id={id} className="text-sm font-semibold text-slate-100">
            {label}
          </span>
          <span aria-hidden="true" className="inline-flex items-center gap-1.5 font-mono text-sm text-cyan-200 tabular-nums">
            {full && <LuCheck className="size-4" />}
            {full ? done : `${now}%`}
          </span>
        </div>
        <div role="progressbar" aria-labelledby={id} aria-valuemin={0} aria-valuemax={100} aria-valuenow={now} className={styles.bar}>
          {columns.map((n, i) => (
            <span key={i} className={styles.column} data-edge={(!full && i === edge) || undefined} style={{ '--empty': ROWS - n } as CSSProperties}>
              <span className={styles.fill} />
            </span>
          ))}
        </div>
        <span role="status" className="sr-only">
          {full ? done : ''}
        </span>
      </div>
    </div>
  )
}
