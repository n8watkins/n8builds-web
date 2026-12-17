'use client'
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { shiftDay, type HeatCell } from '@/lib/commit-heatmap'

// The commit heatmap's grid (lib/commit-heatmap.ts has the numbers): a column per
// week, Sunday at the top, newest on the right. One green ramp from "quiet" to the
// busiest quarter of days (sequential: one hue, light = more, on the dark surface).
// A day's mark is its own hit target: hover, tap or arrow keys show it in one
// tooltip. The picture is aria-hidden; the text version is the caption and table
// next to it (CommitActivityPanel).

const CELL = 12
const GAP = 3
const PITCH = CELL + GAP
const LEFT = 30
const TOP = 18

/** Quiet, then four steps up: lighter = more commits. */
export const LEVEL_FILL = ['rgba(148,163,184,0.13)', '#065f46', '#059669', '#34d399', '#a7f3d0'] as const

const longDay = (day: string) =>
  new Date(`${day}T12:00:00Z`).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
const monthShort = (day: string) => new Date(`${day}T12:00:00Z`).toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' })
const commits = (n: number) => (n === 0 ? 'No commits' : `${n} ${n === 1 ? 'commit' : 'commits'}`)

type Props = {
  weeks: (HeatCell | null)[][]
  thresholds: [number, number, number]
  /**
   * The narrowest the grid is drawn before it scrolls sideways, as a share of its natural size
   * (1 by default). Below 1 the days shrink to fit a half-width card (the compact log, 2026-12-17).
   */
  minScale?: number
}

export default function CommitHeatmap({ weeks, thresholds, minScale = 1 }: Props) {
  const scroller = useRef<HTMLDivElement>(null)
  const [picked, setPicked] = useState<{ cell: HeatCell; x: number; y: number } | null>(null)
  const [keyboard, setKeyboard] = useState(false)

  const width = LEFT + weeks.length * PITCH
  const height = TOP + 7 * PITCH
  const all = weeks.flat().filter((c): c is HeatCell => !!c)
  const first = all[0]?.day
  const last = all.at(-1)?.day

  // Newest on the right: a phone's narrow window opens on today, and scrolls back in time.
  useEffect(() => {
    const el = scroller.current
    if (el) el.scrollLeft = el.scrollWidth
  }, [])

  // The pixel position of a day inside the scroller's content, for the tooltip.
  const place = (day: string) => {
    const col = weeks.findIndex((w) => w.some((c) => c?.day === day))
    const row = weeks[col]?.findIndex((c) => c?.day === day) ?? 0
    return { col, row }
  }

  const show = (cell: HeatCell, anchor: DOMRect | null) => {
    const wrap = scroller.current?.parentElement?.getBoundingClientRect()
    if (!wrap) return
    const { col, row } = place(cell.day)
    const scrollLeft = scroller.current?.scrollLeft ?? 0
    const scale = (scroller.current?.querySelector('svg')?.getBoundingClientRect().width ?? width) / width
    const x = anchor ? anchor.left - wrap.left + anchor.width / 2 : (LEFT + col * PITCH + CELL / 2) * scale - scrollLeft
    const y = anchor ? anchor.top - wrap.top : (TOP + row * PITCH) * scale
    // Kept inside the figure, so the tooltip is never cut off at either edge.
    setPicked({ cell, x: Math.min(Math.max(x, 70), Math.max(70, wrap.width - 70)), y })
  }

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const step: Record<string, number> = { ArrowLeft: -7, ArrowRight: 7, ArrowUp: -1, ArrowDown: 1 }
    if (!(e.key in step) || !first || !last) return
    e.preventDefault()
    setKeyboard(true)
    const from = picked?.cell.day ?? last
    let day = shiftDay(from, step[e.key])
    if (day < first) day = first
    if (day > last) day = last
    const cell = all.find((c) => c.day === day)
    if (!cell) return
    show(cell, null)
    // Keep the day in view while arrowing back through a scrolled phone window.
    const el = scroller.current
    if (el) {
      const scale = (el.querySelector('svg')?.getBoundingClientRect().width ?? width) / width
      const x = (LEFT + place(day).col * PITCH) * scale
      if (x < el.scrollLeft + 24) el.scrollLeft = Math.max(0, x - 48)
      else if (x + PITCH * scale > el.scrollLeft + el.clientWidth - 24) el.scrollLeft = x + PITCH * scale - el.clientWidth + 48
    }
  }

  const onPointer = (e: PointerEvent<SVGGElement>, cell: HeatCell) => {
    setKeyboard(false)
    show(cell, (e.currentTarget as SVGGElement).getBoundingClientRect())
  }

  // Month names over the first week a month starts in; skipped where two would touch.
  const labels: { col: number; text: string }[] = []
  let lastCol = -10
  weeks.forEach((w, col) => {
    const firstDay = w.find((c) => c && c.day.slice(8) <= '07' && c.day.slice(8) >= '01')
    if (!firstDay || (col > 0 && weeks[col - 1].some((c) => c?.day.slice(0, 7) === firstDay.day.slice(0, 7)))) return
    if (col - lastCol < 3) return
    labels.push({ col, text: monthShort(firstDay.day) })
    lastCol = col
  })

  return (
    <div className="relative" data-commit-heatmap>
      <div
        ref={scroller}
        role="group"
        tabIndex={0}
        aria-label="Commits per day. Use the arrow keys to move between days."
        onKeyDown={onKey}
        onFocus={() => {
          if (!picked && last) {
            setKeyboard(true)
            const cell = all.find((c) => c.day === last)
            if (cell) show(cell, null)
          }
        }}
        onBlur={() => keyboard && setPicked(null)}
        onPointerLeave={(e) => e.pointerType === 'mouse' && setPicked(null)}
        className="overflow-x-auto overscroll-x-contain rounded-lg pb-1 [-webkit-tap-highlight-color:transparent] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400"
      >
        <svg
          viewBox={`0 0 ${width} ${height}`}
          aria-hidden="true"
          className="block h-auto"
          style={{ width: '100%', minWidth: Math.round(width * minScale) }}
          onPointerLeave={(e) => e.pointerType === 'mouse' && setPicked(null)}
        >
          {labels.map((l) => (
            <text key={l.col} x={LEFT + l.col * PITCH} y={10} className="fill-slate-400" fontSize="10">
              {l.text}
            </text>
          ))}
          {[1, 3, 5].map((row) => (
            <text key={row} x={0} y={TOP + row * PITCH + CELL - 2} className="fill-slate-400" fontSize="10">
              {['Mon', 'Wed', 'Fri'][(row - 1) / 2]}
            </text>
          ))}
          {weeks.map((w, col) =>
            w.map((cell, row) =>
              cell ? (
                <g
                  key={cell.day}
                  data-day={cell.day}
                  data-count={cell.count}
                  data-level={cell.level}
                  transform={`translate(${LEFT + col * PITCH - GAP / 2} ${TOP + row * PITCH - GAP / 2})`}
                  onPointerEnter={(e) => onPointer(e, cell)}
                  onPointerDown={(e) => onPointer(e, cell)}
                >
                  {/* The hit area is the whole pitch, gap included: bigger than the mark. */}
                  <rect width={PITCH} height={PITCH} fill="transparent" />
                  <rect
                    x={GAP / 2}
                    y={GAP / 2}
                    width={CELL}
                    height={CELL}
                    rx={2.5}
                    fill={LEVEL_FILL[cell.level]}
                    stroke={picked?.cell.day === cell.day ? '#f1f5f9' : 'none'}
                    strokeWidth={1.5}
                  />
                </g>
              ) : null,
            ),
          )}
        </svg>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-xs text-slate-400">
        <span aria-live="polite" className="sr-only" data-heatmap-live>
          {picked ? `${commits(picked.cell.count)} on ${longDay(picked.cell.day)}` : ''}
        </span>
        <span className="flex items-center gap-1.5" aria-hidden="true" data-heatmap-legend>
          Fewer
          {LEVEL_FILL.map((fill, level) => (
            <span key={level} className="h-3 w-3 rounded-[3px]" style={{ background: fill }} />
          ))}
          More
        </span>
        <span aria-hidden="true" className="lg:hidden">Scroll sideways for earlier months</span>
      </div>

      {picked && (
        <div
          role="presentation"
          data-heatmap-tooltip
          className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-lg border border-white/12 bg-[#0d1b30] px-2.5 py-1.5 text-xs shadow-lg shadow-black/40"
          style={{ left: picked.x, top: picked.y - 8 }}
        >
          <span className="block text-sm font-semibold tabular-nums text-slate-50">{commits(picked.cell.count)}</span>
          <span className="block text-slate-400">{longDay(picked.cell.day)}</span>
        </div>
      )}
      <span hidden data-heatmap-thresholds={thresholds.join(',')} />
    </div>
  )
}
