'use client'
import { useEffect, useRef } from 'react'
import { GLOWS } from '@/components/glows'
import styles from './DriftingGlows.module.css'

/**
 * Each glow's drift: its own loop length, delay and reach, so they never move
 * in step, and a little more color than when still, so the movement reads.
 * The sideways reach is capped by the screen's width, so a phone keeps them in view.
 * Negative delays start them mid-loop.
 */
const DRIFTS = [
  { color: 'from-cyan-500/15', time: '46s', delay: '-9s', x: 'min(16rem, 35vw)', y: '9rem' },
  { color: 'from-blue-600/16', time: '58s', delay: '-31s', x: 'max(-18rem, -35vw)', y: '10rem' },
  { color: 'from-teal-500/14', time: '52s', delay: '-18s', x: 'min(18rem, 35vw)', y: '-9rem' },
  { color: 'from-indigo-600/14', time: '64s', delay: '-40s', x: 'max(-16rem, -35vw)', y: '-11rem' },
  { color: 'from-emerald-500/11', time: '50s', delay: '-4s', x: 'min(16rem, 35vw)', y: '9rem' },
]

/**
 * The stronger preview's (owner, 2026-12-23: "some movement in the background in
 * general, or a slight change in background"): brighter, further and quicker,
 * with a second color per glow that fades in and out over the first.
 */
const STRONG_DRIFTS = [
  { color: 'from-cyan-400/25', tint: 'from-violet-500/30', time: '28s', delay: '-9s', x: 'min(26rem, 35vw)', y: '15rem' },
  { color: 'from-blue-500/28', tint: 'from-teal-400/26', time: '34s', delay: '-21s', x: 'max(-28rem, -35vw)', y: '16rem' },
  { color: 'from-teal-400/22', tint: 'from-blue-500/30', time: '31s', delay: '-14s', x: 'min(28rem, 35vw)', y: '-15rem' },
  { color: 'from-violet-500/26', tint: 'from-cyan-400/22', time: '37s', delay: '-27s', x: 'max(-26rem, -35vw)', y: '-17rem' },
  { color: 'from-emerald-400/18', tint: 'from-sky-500/26', time: '29s', delay: '-4s', x: 'min(26rem, 35vw)', y: '14rem' },
  { color: 'from-blue-500/22', tint: 'from-teal-400/22', time: '26s', delay: '-12s', x: 'max(-22rem, -35vw)', y: '8rem' },
]

/** The stronger preview has one more, beside the hero: the rest start below a phone's first screen. */
const STRONG_GLOWS = [...GLOWS, { at: 'right-[-20%] top-[-3%] h-136 w-136' }]

/**
 * A preview's drifting glows (owner, 2026-12-13 and 2026-12-23): the homepage's
 * own (components/HomeEffects.tsx), moving. Its own file, so `/` never loads
 * it: a preview hands it to HomePage's `parts`.
 */
export default function DriftingGlows({ strong = false }: { strong?: boolean }) {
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
      data-ambient={strong ? 'strong' : 'calm'}
      className="fade-in pointer-events-none absolute inset-0 z-0 overflow-hidden"
      style={{ animationDuration: '0.8s' }}
    >
      {(strong ? STRONG_GLOWS : GLOWS).map((glow, i) => {
        const drift = (strong ? STRONG_DRIFTS : DRIFTS)[i]
        return (
          <div
            key={glow.at}
            className={`absolute ${glow.at} scale-[1.6] bg-radial ${drift.color} ${styles.drift} to-transparent to-70%`}
            style={{
              ['--drift-time' as string]: drift.time,
              ['--drift-delay' as string]: drift.delay,
              ['--drift-x' as string]: drift.x,
              ['--drift-y' as string]: drift.y,
            }}
          >
            {'tint' in drift && <span data-tint="" className={`absolute inset-0 bg-radial ${drift.tint} ${styles.tint} to-transparent to-70%`} />}
          </div>
        )
      })}
    </div>
  )
}
