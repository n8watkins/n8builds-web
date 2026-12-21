'use client'
import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react'
import type { IconType } from 'react-icons'
import { FiGitCommit, FiPause, FiPlay } from 'react-icons/fi'
import { LuFlame, LuLockOpen, LuRocket, LuTrophy } from 'react-icons/lu'
import { usePageVisible } from '@/hooks/usePageVisible'
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion'
import type { StatFigure } from '@/lib/commit-heatmap'
import './statpill.css'

// The build log's figures in one pill that moves through them (round 4, owner, 2026-12-21: he likes the
// rotating pill, not the gray flap tiles, and wants "some visual indicator for it going to be moving to
// the next thing"). Three looks of one thing, picked with `look`:
//   ring   a pill whose icon sits in a ring, one arc a figure; the current arc fills
//   story  a small panel with a bar a figure along its top and the number large
//   rail   the figure beside a rail of every figure's icon; the lit icon fills, and any can be picked
//
// The indicator is the clock: the fill is one CSS animation, and its end brings the next figure, so what
// it shows is always true. It holds with the pill: on hover, on keyboard focus, in a background tab, off
// screen and after the pause button (WCAG 2.2.2). Every figure is laid out in the same place, so the pill
// is as wide as its longest one and never moves. Under reduced motion nothing fills or slides: the
// figures change by a plain timer and the indicator steps. Screen readers get a list of all of them.

/** How long a figure stays up. The fill's length in statpill.css follows it. */
const HOLD_MS = 5000
/** Under reduced motion. */
const HOLD_STILL_MS = 6000

const ICONS: Record<StatFigure['id'], IconType> = {
  commits: FiGitCommit,
  streak: LuFlame,
  peak: LuTrophy,
  split: LuLockOpen,
  changes: LuRocket,
}

export type StatPillLook = 'ring' | 'story' | 'rail'
type Props = { figures: StatFigure[]; /** Every figure in words, for screen readers. */ spoken: string[]; look?: StatPillLook }

export default function StatPill({ figures, spoken, look = 'ring' }: Props) {
  const count = figures.length
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const [onScreen, setOnScreen] = useState(true)
  const still = usePrefersReducedMotion()
  const visible = usePageVisible()
  const root = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = root.current
    if (!el) return
    const observer = new IntersectionObserver((seen) => setOnScreen(seen.at(-1)!.isIntersecting))
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const holding = paused || hovered || focused || !visible || !onScreen
  const next = useCallback(() => setIndex((i) => (i + 1) % count), [count])
  useEffect(() => {
    if (!still || holding || count < 2) return
    const t = setTimeout(next, HOLD_STILL_MS)
    return () => clearTimeout(t)
  }, [still, holding, index, next, count])

  /** Where a figure stands: shown already, up now, or still to come. */
  const at = (i: number) => (i === index ? 'now' : i < index ? 'past' : 'next')
  const fillEnd = { onAnimationEnd: () => !still && next() }

  const figure = (f: StatFigure, i: number) => (
    <span key={f.id} className="statpill-figure" data-at={at(i)}>
      <span className="statpill-main">
        <b>{f.value}</b> {f.label}
      </span>
      <span className="statpill-aside">{f.aside}</span>
    </span>
  )
  const icon = (f: StatFigure, i: number) => {
    const Icon = ICONS[f.id]
    return <Icon key={f.id} aria-hidden="true" className="statpill-icon" data-at={at(i)} data-figure={f.id} />
  }

  const pause = (
    <button type="button" onClick={() => setPaused((p) => !p)} aria-pressed={paused} className="statpill-pause" data-statpill-pause>
      {paused ? <FiPlay aria-hidden="true" className="h-3.5 w-3.5 translate-x-px fill-current" /> : <FiPause aria-hidden="true" className="h-3.5 w-3.5 fill-current" />}
      <span className="sr-only">Pause the figures</span>
    </button>
  )

  return (
    <div
      ref={root}
      className={`statpill statpill--${look}`}
      style={{ '--statpill-hold': `${HOLD_MS}ms`, '--statpill-count': count } as CSSProperties}
      onPointerEnter={(e) => e.pointerType === 'mouse' && setHovered(true)}
      onPointerLeave={(e) => e.pointerType === 'mouse' && setHovered(false)}
      // Keyboard focus only: a tap leaves focus on a button, and would hold the pill for good.
      onFocus={(e) => setFocused(e.target.matches(':focus-visible'))}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setFocused(false)}
      data-statpill={look}
      data-figure={figures[index].id}
      data-view={index}
      data-holding={holding ? '' : undefined}
      data-still={still ? '' : undefined}
    >
      <p className="sr-only">The build log in figures</p>
      <ul className="sr-only">
        {spoken.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ul>

      {look === 'ring' && (
        <span aria-hidden="true" className="statpill-dial">
          <svg viewBox="0 0 44 44" className="statpill-arcs">
            {figures.map((f, i) => (
              // Each arc is a fifth of the ring, less the gap between two.
              <g key={f.id} transform={`rotate(${(360 / count) * i - 90 + 180 / count / 6} 22 22)`}>
                <circle cx="22" cy="22" r="20" pathLength={count * 100} className="statpill-arc" />
                {at(i) !== 'next' && (
                  <circle cx="22" cy="22" r="20" pathLength={count * 100} className="statpill-arc-fill" data-at={at(i)} {...(i === index ? fillEnd : {})} />
                )}
              </g>
            ))}
          </svg>
          {figures.map(icon)}
        </span>
      )}

      {look === 'story' && (
        <span aria-hidden="true" className="statpill-bars">
          {figures.map((f, i) => (
            <span key={f.id} className="statpill-bar">
              {at(i) !== 'next' && <span className="statpill-fill" data-at={at(i)} {...(i === index ? fillEnd : {})} />}
            </span>
          ))}
        </span>
      )}
      {look === 'story' && (
        <span aria-hidden="true" className="statpill-tile">
          {figures.map(icon)}
        </span>
      )}

      <span aria-hidden="true" className="statpill-figures" data-statpill-figures>
        {figures.map(figure)}
      </span>

      {look === 'rail' && (
        <span role="group" aria-label="Pick a figure" className="statpill-rail">
          {figures.map((f, i) => {
            const Icon = ICONS[f.id]
            return (
              <button key={f.id} type="button" aria-pressed={i === index} onClick={() => setIndex(i)} className="statpill-stop" data-at={at(i)} data-figure={f.id}>
                <Icon aria-hidden="true" className="h-4 w-4" />
                <span className="sr-only">{f.name}</span>
                {i === index && (
                  <span aria-hidden="true" className="statpill-track">
                    <span className="statpill-fill" data-at="now" {...fillEnd} />
                  </span>
                )}
              </button>
            )
          })}
        </span>
      )}
      {pause}
    </div>
  )
}
