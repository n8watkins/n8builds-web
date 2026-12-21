'use client'
import { useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react'
import { countsPrivate, shiftDay, splitBlocks, splitCount, type SplitActivity, type SplitCell } from '@/lib/commit-heatmap'
import './commitsplit.css'

// The commit grid with private and public work told apart (round 4, owner, 2026-12-21). A day is a tile:
// its shade is the private commits, and a bright square inside it, bigger with more, is the public ones.
// So the two differ in shape and place as well as color, and a day shows both at once. The year is two
// rows of six months (lib/commit-heatmap.ts, `splitBlocks`), which fills the card with big days and fits a
// phone whole. Hover, tap or arrow keys read a day; the text version is the summary and table beside it.

const longDay = (day: string) =>
  new Date(`${day}T12:00:00Z`).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
const shortDay = (day: string) =>
  new Date(`${day}T12:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })
const monthName = (month: string) =>
  new Date(`${month}-15T12:00:00Z`).toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' })

/** Half the tooltip's widest, in pixels: it stays this far inside the grid's edges. */
const TIP_HALF = 88
const STEPS: Record<string, number> = { ArrowLeft: -7, ArrowRight: 7, ArrowUp: -1, ArrowDown: 1 }

export default function CommitSplitGrid({ activity }: { activity: SplitActivity }) {
  const { from, to } = activity
  const withPrivate = countsPrivate(activity.scope)
  const blocks = useMemo(() => splitBlocks(activity), [activity])
  const cells = useMemo(() => {
    const days = blocks.flatMap((b) => b.weeks.flat()).filter((c): c is SplitCell => !!c && !c.future)
    return new Map(days.map((c) => [c.day, c]))
  }, [blocks])
  const cols = Math.max(...blocks.map((b) => b.weeks.length))
  const root = useRef<HTMLDivElement>(null)
  const [picked, setPicked] = useState<{ cell: SplitCell; x: number; y: number } | null>(null)

  const show = (day: string) => {
    const cell = cells.get(day)
    const box = root.current?.getBoundingClientRect()
    const mark = root.current?.querySelector(`[data-day="${day}"]`)?.getBoundingClientRect()
    if (!cell || !box || !mark) return
    const x = mark.left - box.left + mark.width / 2
    setPicked({ cell, x: Math.min(Math.max(x, TIP_HALF), Math.max(TIP_HALF, box.width - TIP_HALF)), y: mark.top - box.top })
  }
  const onPointer = (e: PointerEvent<HTMLDivElement>) => {
    const day = (e.target as HTMLElement).closest<HTMLElement>('[data-day]')?.dataset.day
    if (day && day !== picked?.cell.day) show(day)
  }
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Escape') setPicked(null)
    if (!(e.key in STEPS)) return
    e.preventDefault()
    const day = picked ? shiftDay(picked.cell.day, STEPS[e.key]) : to
    show(day < from ? from : day > to ? to : day)
  }

  return (
    <div className="relative" data-commit-heatmap>
      <div
        ref={root}
        role="group"
        tabIndex={0}
        aria-label="Commits per day. Use the arrow keys to move between days."
        onKeyDown={onKey}
        onFocus={(e) => !picked && e.currentTarget.matches(':focus-visible') && show(to)}
        onBlur={() => setPicked(null)}
        onPointerMove={onPointer}
        onPointerDown={onPointer}
        onPointerLeave={(e) => e.pointerType === 'mouse' && setPicked(null)}
        className="commitsplit rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan-300"
        style={{ '--commitsplit-cols': cols } as CSSProperties}
      >
        {blocks.map((block) => (
          <div key={block.months[0].month} aria-hidden="true" className="commitsplit-block" data-heatmap-block>
            {block.months.map((m) => (
              <span key={m.month} className="commitsplit-month" style={{ gridColumn: m.col + 2 }}>
                {monthName(m.month)}
              </span>
            ))}
            {['Mon', 'Wed', 'Fri'].map((name, i) => (
              <span key={name} className="commitsplit-weekday" style={{ gridRow: i * 2 + 3 }} data-heatmap-weekday>
                {name.charAt(0)}
                <span className="max-sm:hidden">{name.slice(1)}</span>
              </span>
            ))}
            {block.weeks.map((week, col) =>
              week.map(
                (cell, row) =>
                  cell && (
                    <span
                      key={cell.day}
                      className="commitsplit-day"
                      style={{ gridColumn: col + 2, gridRow: row + 2 }}
                      {...(cell.future
                        ? { 'data-future': '' }
                        : { 'data-day': cell.day, 'data-private': cell.privateLevel, 'data-public': cell.publicLevel })}
                      data-picked={picked?.cell.day === cell.day ? '' : undefined}
                    >
                      {cell.publicLevel > 0 && <i />}
                    </span>
                  ),
              ),
            )}
          </div>
        ))}
      </div>

      <span aria-live="polite" className="sr-only" data-heatmap-live>
        {picked ? `${shortDay(picked.cell.day)}: ${splitCount(picked.cell, withPrivate)}` : ''}
      </span>
      {picked && (
        <div
          role="presentation"
          data-heatmap-tooltip
          className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-lg border border-white/12 bg-[#0d1b30] px-2.5 py-1.5 text-xs shadow-lg shadow-black/40"
          style={{ left: picked.x, top: picked.y - 8 }}
        >
          <span className="block text-sm font-semibold tabular-nums text-slate-50">{splitCount(picked.cell, withPrivate)}</span>
          <span className="block text-slate-400">{longDay(picked.cell.day)}</span>
        </div>
      )}
    </div>
  )
}
