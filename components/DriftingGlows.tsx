'use client'
import { useEffect, useRef } from 'react'
import { GLOWS } from '@/components/glows'
import styles from './DriftingGlows.module.css'

/**
 * Each glow's drift: its own loop length, delay and reach, so they never move
 * in step, and a little more color than when still, so the movement reads.
 * Negative delays start them mid-loop.
 */
const DRIFTS = [
  { color: 'from-cyan-500/15', time: '46s', delay: '-9s', x: '16rem', y: '9rem' },
  { color: 'from-blue-600/16', time: '58s', delay: '-31s', x: '-18rem', y: '10rem' },
  { color: 'from-teal-500/14', time: '52s', delay: '-18s', x: '18rem', y: '-9rem' },
  { color: 'from-indigo-600/14', time: '64s', delay: '-40s', x: '-16rem', y: '-11rem' },
  { color: 'from-emerald-500/11', time: '50s', delay: '-4s', x: '16rem', y: '9rem' },
]

/**
 * The preview's drifting glows (owner, 2026-12-13): the homepage's own
 * (components/HomeEffects.tsx), moving slowly. Its own file, so `/` never
 * loads it: a preview hands it to HomePage's `parts`.
 */
export default function DriftingGlows() {
  const layer = useRef<HTMLDivElement>(null)

  // A drifting glow that is off screen holds still, so the page draws nothing it cannot show.
  useEffect(() => {
    if (!layer.current) return
    const sight = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) entry.target.toggleAttribute('data-offscreen', !entry.isIntersecting)
      },
      { rootMargin: '25% 0px' },
    )
    for (const glow of layer.current.children) sight.observe(glow)
    return () => sight.disconnect()
  }, [])

  return (
    <div
      ref={layer}
      aria-hidden
      data-ambient=""
      className="fade-in pointer-events-none absolute inset-0 z-0 overflow-hidden"
      style={{ animationDuration: '0.8s' }}
    >
      {GLOWS.map((glow, i) => (
        <div
          key={glow.at}
          className={`absolute ${glow.at} scale-[1.6] bg-radial ${DRIFTS[i].color} ${styles.drift} to-transparent to-70%`}
          style={{
            ['--drift-time' as string]: DRIFTS[i].time,
            ['--drift-delay' as string]: DRIFTS[i].delay,
            ['--drift-x' as string]: DRIFTS[i].x,
            ['--drift-y' as string]: DRIFTS[i].y,
          }}
        />
      ))}
    </div>
  )
}
