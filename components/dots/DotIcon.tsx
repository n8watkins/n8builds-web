import { DOT_GRID, dotIcons, type DotIconName } from '@/data/dotIcons'
import { cn } from '@/lib/utils'

/** The icon's dots in diagonal bands, so it can print itself corner to corner. Faint edge dots are their own paths. */
const BANDS = 6
const printed = Object.fromEntries(
  Object.entries(dotIcons).map(([name, rows]) => {
    const bright = Array<string>(BANDS).fill('')
    const faint = Array<string>(BANDS).fill('')
    rows.forEach((row, y) =>
      [...row].forEach((cell, x) => {
        if (cell === '.') return
        const band = Math.min(BANDS - 1, Math.floor(((x + y) / (2 * DOT_GRID - 1)) * BANDS))
        // A zero-length line with round ends is a dot.
        ;(cell === '#' ? bright : faint)[band] += `M${x + 0.5} ${y + 0.5}h0`
      }),
    )
    return [name, { bright, faint }]
  }),
) as Record<DotIconName, { bright: string[]; faint: string[] }>

/**
 * An icon printed in dots (the dots look, /preview/dots). It draws in
 * currentColor and prints itself, corner to corner, when it or the link or
 * button around it is hovered, or when a parent has `data-lit`
 * (app/preview/dots/look.css).
 */
export default function DotIcon({ name, className }: { name: DotIconName; className?: string }) {
  const { bright, faint } = printed[name]
  return (
    <svg
      viewBox={`0 0 ${DOT_GRID} ${DOT_GRID}`}
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      aria-hidden="true"
      className={cn('dot-icon shrink-0 overflow-visible', className)}
    >
      {bright.map((d, i) => (
        <g key={i} style={{ ['--band' as string]: i }}>
          {d && <path d={d} strokeWidth="0.82" />}
          {faint[i] && <path d={faint[i]} strokeWidth="0.5" opacity="0.6" />}
        </g>
      ))}
    </svg>
  )
}
