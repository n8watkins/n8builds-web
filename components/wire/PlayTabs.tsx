'use client'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import styles from './PlayTabs.module.css'

export type Trade = 'pool' | 'hvac' | 'landscaping' | 'roofing'

// Lucide's waves, fan, trees and house (ISC), with the parts that move on their own; the house is redrawn so its roof can lift.
const ICONS: Record<Trade, ReactNode> = {
  pool: ['M2 6', 'M2 12', 'M2 18'].map((at) => (
    <path key={at} className={styles.wave} d={`${at}c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1`} />
  )),
  hvac: (
    <>
      <path
        className={styles.blade}
        d="M10.827 16.379a6.082 6.082 0 0 1-8.618-7.002l5.412 1.45a6.082 6.082 0 0 1 7.002-8.618l-1.45 5.412a6.082 6.082 0 0 1 8.618 7.002l-5.412-1.45a6.082 6.082 0 0 1-7.002 8.618l1.45-5.412Z"
      />
      <path d="M12 12v.01" />
    </>
  ),
  landscaping: (
    <>
      <g className={styles.tree}>
        <path d="M10 10v.2A3 3 0 0 1 8.9 16H5a3 3 0 0 1-1-5.8V10a3 3 0 0 1 6 0Z" />
        <path d="M7 16v6" />
      </g>
      <g className={styles.tree}>
        <path d="M13 19v3" />
        <path d="M12 19h8.3a1 1 0 0 0 .7-1.7L18 14h.3a1 1 0 0 0 .7-1.7L16 9h.2a1 1 0 0 0 .8-1.7L13 3l-1.4 1.5" />
      </g>
    </>
  ),
  roofing: (
    <>
      <path d="M5 11v8a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-8" />
      <path d="M15 21v-6a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v6" />
      <path className={styles.roof} d="M2 11l8.7-7.6a2 2 0 0 1 2.6 0L22 11" />
    </>
  ),
}

export interface PlayTab {
  id: string
  name: string
  /** What the button does, for a screen reader. */
  label: string
  kind: Trade
}

/**
 * One chip per trade, with a frame that springs to the picked one and an icon
 * that plays when its chip is picked, pressed again, or pointed at.
 */
export default function PlayTabs({ tabs, index, onPick, className = '' }: { tabs: PlayTab[]; index: number; onPick: (i: number) => void; className?: string }) {
  const box = useRef<HTMLDivElement>(null)
  const [frame, setFrame] = useState<{ x: number; y: number; w: number; h: number } | null>(null)
  // Which icon is playing; `n` changes each time, so pressing a chip again starts it over.
  const [play, setPlay] = useState({ i: -1, n: 0 })
  const [shown, setShown] = useState(index)
  if (shown !== index) {
    setShown(index)
    setPlay({ i: index, n: play.n + 1 })
  }

  useEffect(() => {
    const el = box.current
    if (!el) return
    const place = () => {
      const chip = el.querySelectorAll('button')[index]
      if (chip) setFrame({ x: chip.offsetLeft, y: chip.offsetTop, w: chip.offsetWidth, h: chip.offsetHeight })
    }
    place()
    const sizes = new ResizeObserver(place)
    sizes.observe(el)
    return () => sizes.disconnect()
  }, [index])

  const start = (i: number) => setPlay((p) => ({ i, n: p.n + 1 }))
  return (
    <div ref={box} data-play-tabs="" className={`${styles.tabs} ${className}`}>
      {tabs.map((tab, i) => (
        <button
          key={tab.id}
          type="button"
          aria-label={tab.label}
          aria-current={i === index}
          className={styles.chip}
          onClick={() => (i === index ? start(i) : onPick(i))}
          onPointerEnter={(e) => e.pointerType === 'mouse' && start(i)}
        >
          <svg
            key={play.i === i ? play.n : 0}
            data-playing={play.i === i || undefined}
            className={play.i === i ? styles.play : undefined}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            {ICONS[tab.kind]}
          </svg>
          {tab.name}
        </button>
      ))}
      {frame && <span aria-hidden="true" data-frame="" className={styles.frame} style={{ translate: `${frame.x}px ${frame.y}px`, width: frame.w, height: frame.h }} />}
    </div>
  )
}
