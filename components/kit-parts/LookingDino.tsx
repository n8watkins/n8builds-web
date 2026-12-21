'use client'
import { useRef } from 'react'
import { DINO_COLS, DINO_FRAMES, DINO_ROWS, framePaths } from '@/components/features/dino/sprite'
import { useOnScreen } from './useOnScreen'
import styles from './LookingDino.module.css'

const FRAMES = [framePaths(DINO_FRAMES.stepA), framePaths(DINO_FRAMES.stepB)]

/**
 * The site's dino looking for something that is not there: a few steps one way, turns, a few
 * steps the other, and back. It looks once, then waits. `pixel` is the size of one of its
 * pixels and `range` how many of them it walks each way. Decoration: the words say what is missing.
 */
export default function LookingDino({ pixel = 4, range = 9, className = '' }: { pixel?: number; range?: number; className?: string }) {
  const box = useRef<HTMLSpanElement>(null)
  const onScreen = useOnScreen(box)
  return (
    <span
      ref={box}
      aria-hidden="true"
      data-looking-dino=""
      data-still={!onScreen || undefined}
      className={`${styles.dino} ${className}`}
      style={{ width: DINO_COLS * pixel, '--range': `${range * pixel}px` } as React.CSSProperties}
    >
      <span className={styles.turn}>
        <svg viewBox={`0 0 ${DINO_COLS} ${DINO_ROWS}`} shapeRendering="crispEdges">
          {FRAMES.map((paths, i) => (
            <g key={i} className={i ? styles.stepB : styles.stepA}>
              <path d={paths.body} fill="var(--color-cyan-300)" />
              <path d={paths.eye} fill="var(--color-darkBlue)" />
              <path d={paths.shine} fill="var(--color-white)" />
            </g>
          ))}
        </svg>
      </span>
    </span>
  )
}
