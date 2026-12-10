/**
 * The cards' history chart and the tiles' sparklines, as SVG. The full chart
 * has its scale at the right and "1 hour ago" / "now" under it; the strip
 * (dense cards) is the lines alone. The memory chart draws the alert level as
 * a quiet dashed line.
 */
import { RANGES, type Range } from './data'

export interface ChartLine {
  values: number[]
  color: string
  /** An area under the line (the first line of a chart). */
  area?: boolean
  dashed?: boolean
  width?: number
}

const pathOf = (v: number[], max: number, x0: number, w: number, h: number) =>
  v.map((y, i) => `${i ? 'L' : 'M'}${(x0 + (i / (v.length - 1)) * w).toFixed(1)} ${(h - 2 - Math.min(1, y / max) * (h - 5)).toFixed(1)}`).join('')

export function Chart({
  lines,
  max,
  scale,
  range,
  width,
  height,
  strip = false,
  level,
  label,
}: {
  lines: ChartLine[]
  max: number
  /** The top of the scale, at the right ("100%", "32 GB"). */
  scale: string
  range: Range
  width: number
  height: number
  strip?: boolean
  /** A dashed alert level, 0 to 1 of max, and its label. */
  level?: { at: number; label: string }
  /** What the chart shows, for a screen reader. */
  label: string
}) {
  const pw = width - (strip ? 0 : 38)
  const ph = height - (strip ? 0 : 16)
  const ago = RANGES.find((r) => r.id === range)!.ago
  return (
    <div className="gw" style={{ height }}>
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`${label}, ${ago} to now`}>
        <line x1="0" x2={pw} y1={ph - 0.5} y2={ph - 0.5} stroke="var(--line)" />
        {!strip && (
          <>
            <line x1="0" x2={pw} y1="3" y2="3" stroke="var(--line)" />
            <text x={pw + 6} y="7">
              {scale}
            </text>
          </>
        )}
        {lines.map((l, i) => {
          const d = pathOf(l.values, max, 0, pw, ph)
          return (
            <g key={i}>
              {l.area && <path d={`${d}L${pw} ${ph}L0 ${ph}Z`} fill={l.color} fillOpacity={0.16} />}
              <path
                d={d}
                fill="none"
                stroke={l.color}
                strokeWidth={l.width ?? (l.area ? 2 : 1.5)}
                strokeDasharray={l.dashed ? '5 3' : undefined}
                strokeLinejoin="round"
              />
            </g>
          )
        })}
        {level && (
          <>
            <line
              x1="0"
              x2={pw}
              y1={ph - 2 - level.at * (ph - 5)}
              y2={ph - 2 - level.at * (ph - 5)}
              stroke="var(--mute)"
              strokeDasharray="3 4"
              strokeWidth="1"
            />
            {!strip && (
              <text x={pw + 6} y={ph - 2 - level.at * (ph - 5) + 14}>
                {level.label}
              </text>
            )}
          </>
        )}
        {!strip && (
          <>
            <text x="0" y={height - 2}>
              {ago}
            </text>
            <text x={pw} y={height - 2} textAnchor="end">
              now
            </text>
          </>
        )}
      </svg>
    </div>
  )
}

/** A tile's sparkline: the last samples, drawn from the right edge back. */
export function Spark({ values, max, color, width, height, className }: { values: number[]; max: number; color: string; width: number; height: number; className: string }) {
  // The app keeps about a minute and a half on the tile; with fewer samples the line starts part way across.
  const slots = 24
  const w = (width * (values.length - 1)) / (slots - 1)
  const x0 = width - w
  const d = pathOf(values, max, x0, w, height)
  return (
    <svg className={className} width={width} height={height} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" aria-hidden="true">
      <path d={`${d}L${width} ${height}L${x0} ${height}Z`} fill={color} fillOpacity={0.16} />
      <path d={d} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" />
    </svg>
  )
}
