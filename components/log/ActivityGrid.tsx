'use client'
import { useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react'
import { shiftDay } from '@/lib/commit-heatmap'
import { activityGrid, dayInWords, unitOf, type ActivityCell, type DailyActivity } from '@/lib/contributions'
import './activity.css'

// Six months of days in one short grid (build log round 5, owner, 2026-12-21: "a color differentiation
// between private commits and public commits"). Green is public, blue is private; a day with both is split,
// green over blue, by how much of each it had. Brighter is busier. Hover, a tap, a finger drawn across or the
// arrow keys read a day's numbers; the text version is the summary and table beside it.

const longDay = (day: string) =>
  new Date(`${day}T12:00:00Z`).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
const shortDay = (day: string) =>
  new Date(`${day}T12:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })
const monthName = (month: string) =>
  new Date(`${month}-15T12:00:00Z`).toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' })

/** Half the tooltip's width, in pixels (activity.css): it stays this far inside the grid's edges. */
const TIP_HALF = 80
const STEPS: Record<string, number> = { ArrowLeft: -7, ArrowRight: 7, ArrowUp: -1, ArrowDown: 1 }

export default function ActivityGrid({ activity }: { activity: DailyActivity }) {
  const { from, to, counts } = activity
  const grid = useMemo(() => activityGrid(activity), [activity])
  const cells = useMemo(() => new Map(grid.weeks.flat().flatMap((c) => (c ? [[c.day, c] as const] : []))), [grid])
  const root = useRef<HTMLDivElement>(null)
  const [picked, setPicked] = useState<{ cell: ActivityCell; x: number; y: number } | null>(null)

  const show = (day: string) => {
    const cell = cells.get(day)
    const box = root.current?.getBoundingClientRect()
    const mark = root.current?.querySelector(`[data-day="${day}"]`)?.getBoundingClientRect()
    if (!cell || !box || !mark) return
    const x = mark.left - box.left + mark.width / 2
    setPicked({ cell, x: Math.min(Math.max(x, TIP_HALF), Math.max(TIP_HALF, box.width - TIP_HALF)), y: mark.top - box.top })
  }
  const onPointer = (e: PointerEvent<HTMLDivElement>) => {
    // By place, not by target: a finger keeps the day it landed on as its target.
    const day = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('[data-day]')?.dataset.day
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
    <div className="relative" data-activity-grid>
      <div
        ref={root}
        role="group"
        tabIndex={0}
        aria-label={`${unitOf(counts) === 'commit' ? 'Commits' : 'Contributions'} per day. Use the arrow keys to move between days.`}
        onKeyDown={onKey}
        onFocus={(e) => !picked && e.currentTarget.matches(':focus-visible') && show(to)}
        onBlur={() => setPicked(null)}
        onPointerMove={onPointer}
        onPointerDown={onPointer}
        onPointerLeave={(e) => e.pointerType === 'mouse' && setPicked(null)}
        className="activity rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan-300"
        style={{ '--activity-cols': grid.weeks.length } as CSSProperties}
      >
        {grid.months.map((m) => (
          <span key={m.month} aria-hidden="true" className="activity-month" style={{ gridColumn: m.col + 2 }}>
            {monthName(m.month)}
          </span>
        ))}
        {['Mon', 'Wed', 'Fri'].map((name, i) => (
          <span key={name} aria-hidden="true" className="activity-weekday" style={{ gridRow: i * 2 + 3 }} data-activity-weekday>
            {name.charAt(0)}
            <span className="max-sm:hidden">{name.slice(1)}</span>
          </span>
        ))}
        {grid.weeks.map((week, col) =>
          week.map(
            (cell, row) =>
              cell && (
                <span
                  key={cell.day}
                  aria-hidden="true"
                  className="activity-day"
                  style={{ gridColumn: col + 2, gridRow: row + 2, ...(cell.kind === 'both' ? { '--activity-share': `${cell.share}%` } : {}) } as CSSProperties}
                  data-day={cell.day}
                  data-kind={cell.kind}
                  data-level={cell.level}
                  data-picked={picked?.cell.day === cell.day ? '' : undefined}
                />
              ),
          ),
        )}
      </div>

      <span aria-live="polite" className="sr-only" data-activity-live>
        {picked ? `${shortDay(picked.cell.day)}: ${dayInWords(picked.cell, counts)}` : ''}
      </span>
      {picked && (
        <div role="presentation" data-activity-tooltip className="activity-tip" style={{ left: picked.x, top: picked.y - 8 }}>
          <span className="block text-slate-400">{longDay(picked.cell.day)}</span>
          {counts === 'all' && picked.cell.kind !== 'none' ? (
            (['public', 'private'] as const).map((kind) => (
              <span key={kind} className="mt-0.5 flex items-center gap-1.5 text-slate-300">
                <i aria-hidden="true" className="activity-key" data-kind={kind} data-level={3} />
                <b className="font-semibold tabular-nums text-slate-50">{picked.cell[kind].toLocaleString('en-US')}</b> {kind}
              </span>
            ))
          ) : (
            <span className="mt-0.5 block font-semibold tabular-nums text-slate-50">{dayInWords(picked.cell, counts)}</span>
          )}
        </div>
      )}
    </div>
  )
}
