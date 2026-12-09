import { useId } from 'react'
import styles from './CardBackdrop.module.css'

const CELL = 52
const COLS = 40 // 2080px, centered: a phone sees columns 16 to 24
const ROWS = 22

/**
 * The routes the lights run, as grid corners [column, row]. Each one follows
 * the grid's own lines and turns at right angles. The first five cross the
 * middle columns a phone shows; the rest fill a wide screen's sides.
 */
const ROUTES: [number, number][][] = [
  [[13, 3], [19, 3], [19, 7], [23, 7], [23, 12], [27, 12]],
  [[27, 5], [22, 5], [22, 10], [18, 10], [18, 15], [13, 15]],
  [[17, -1], [17, 6], [21, 6], [21, 13], [24, 13], [24, 20]],
  [[23, -1], [23, 2], [20, 2], [20, 9], [16, 9], [16, 17], [12, 17]],
  [[13, 12], [21, 12], [21, 16], [27, 16]],
  [[0, 4], [8, 4], [8, 9], [13, 9]],
  [[40, 8], [33, 8], [33, 13], [27, 13]],
  [[2, 14], [10, 14], [10, 6], [13, 6]],
  [[38, 1], [30, 1], [30, 6], [27, 6]],
]

const d = (route: [number, number][]) => route.map(([x, y], i) => `${i ? 'L' : 'M'}${x * CELL + 0.5} ${y * CELL + 0.5}`).join('')
/** A route's length in cells (every leg is straight along the grid). */
const cells = (route: [number, number][]) => route.slice(1).reduce((sum, [x, y], i) => sum + Math.abs(x - route[i][0]) + Math.abs(y - route[i][1]), 0)

/**
 * One light, as stacked strokes: [length in cells, how far its front sits
 * behind the light's front, strength, width]. Strengths add up where the
 * strokes overlap, which makes the fade at each end (see .trace in the CSS).
 * The first six are the glow, the rest the line itself.
 */
const LIGHT: [number, number, number, number][] = [
  [3.2, 0.45, 0.03, 20],
  [2.7, 0.52, 0.04, 15],
  [2.2, 0.6, 0.05, 11],
  [1.7, 0.68, 0.06, 7.5],
  [1.2, 0.74, 0.08, 5],
  [0.7, 0.8, 0.11, 3],
  [4.5, 0, 0.07, 1],
  [3.6, 0.15, 0.08, 1],
  [2.8, 0.3, 0.09, 1],
  [2.1, 0.42, 0.1, 1],
  [1.5, 0.54, 0.11, 1],
  [1.0, 0.64, 0.12, 1.1],
  [0.6, 0.72, 0.14, 1.2],
  [0.25, 0.8, 0.2, 1.4],
]

/**
 * The networking card's backdrop: a faint grid, and lights that race along
 * its lines and turn at the corners, over two soft glows that drift (owner,
 * 2026-12-08: "the lines that make up the squares ... light up ... kind of
 * like Tron"). Decorative, CSS only; under reduced motion the lights are off.
 */
export default function CardBackdrop() {
  const id = useId()
  return (
    <div aria-hidden="true" data-card-backdrop="" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      <div className={`${styles.glow} ${styles.glowA}`} />
      <div className={`${styles.glow} ${styles.glowB}`} />
      <div className={`${styles.fade} absolute inset-0`}>
        <svg className="absolute left-1/2 top-0 -translate-x-1/2" width={COLS * CELL} height={ROWS * CELL} xmlns="http://www.w3.org/2000/svg" fill="none">
          <defs>
            <pattern id={id} width={CELL} height={CELL} patternUnits="userSpaceOnUse">
              <path d={`M.5 ${CELL}V.5H${CELL}`} stroke="rgba(148,163,184,0.09)" strokeWidth="1" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill={`url(#${id})`} />
          {ROUTES.map((route, i) => {
            const length = cells(route)
            // Lengths in cells, so every light is the same size and speed whatever its route.
            const style = { '--len': length, '--run': `${(length * 0.3 + 3.5 + (i % 3) * 1.6).toFixed(2)}s`, '--wait': `${(i * 0.9) % 4}s` } as React.CSSProperties
            return (
              <g key={i} style={style}>
                {LIGHT.map(([dash, back, o, w], n) => (
                  <path key={n} d={d(route)} pathLength={length} className={styles.trace} style={{ '--dash': dash, '--back': back, '--o': o, '--w': w } as React.CSSProperties} />
                ))}
              </g>
            )
          })}
        </svg>
      </div>
    </div>
  )
}

/** The portrait's surround: a pulse of light and a ring that turns slowly. */
export function PortraitRing() {
  return (
    <>
      <div aria-hidden="true" className={styles.halo} />
      <div aria-hidden="true" className={styles.ring} />
    </>
  )
}
