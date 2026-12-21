'use client'
import { useEffect, useRef, useState } from 'react'
import { DINO_FRAMES } from '@/components/features/dino/sprite'
import { CREATURES, type Creature, type CreatureName, type Put, type World } from '@/components/wire/creatures'
import { useDotField } from '@/components/wire/useDotField'
import { latestEntry } from '@/lib/intersection'
import styles from './LiveDots.module.css'

const CELL = 5

/** Who can live in the dots, with the button that calls each one. */
const WHO: { name: CreatureName; label: string; icon: React.ReactNode }[] = [
  {
    name: 'dino',
    label: 'The dino',
    icon: (
      <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
        {DINO_FRAMES.stepA.flatMap((row, y) => [...row].map((c, x) => (c === '#' || c === 'w' ? <rect key={`${x}-${y}`} x={x} y={y + 1} width="1.05" height="1.05" /> : null)))}
      </svg>
    ),
  },
  {
    name: 'logo',
    label: 'The n8 logo',
    icon: (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <text x="12" y="17.5" textAnchor="middle" fontSize="16" fontWeight="800" fill="currentColor">
          n8
        </text>
      </svg>
    ),
  },
  {
    name: 'light',
    label: 'The loose light',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M3 18h7V7h7" />
        <circle cx="19.5" cy="7" r="2" fill="currentColor" />
      </svg>
    ),
  },
]

/**
 * Currents of dots with something alive in them: it follows the pointer or a
 * finger, and answers a press. The dots are Manaburn's field; the creature is
 * drawn over them on the same grid, and wakes them wherever it goes. Under
 * reduced motion both hold still.
 */
export default function LiveDots({
  start = 'dino',
  who: held,
  onPick,
  speed = 0.5,
}: {
  start?: CreatureName
  /** Who is in there, when the page decides (the component library); otherwise the buttons do. */
  who?: CreatureName
  /** Told when a button calls someone else in. */
  onPick?: (who: CreatureName) => void
  /** How fast the currents run. */
  speed?: number
}) {
  const [own, setWho] = useState(start)
  const who = held ?? own
  return (
    <div data-live-dots={who}>
      <Strip who={who} speed={speed} />
      <div className={styles.foot}>
        <div role="group" aria-label="Who is in the dots" className={styles.who}>
          {WHO.map(({ name, label, icon }) => (
            <button key={name} type="button" aria-label={label} title={label} aria-pressed={who === name} onClick={() => {
                setWho(name)
                onPick?.(name)
              }}>
              {icon}
            </button>
          ))}
        </div>
        <p>
          Moving dots by{' '}
          <a href="https://manaburn.mistystep.io/" target="_blank" rel="noopener noreferrer">
            Manaburn<span className="sr-only"> (opens in a new tab)</span>
          </a>
          , from{' '}
          <a href="https://mistystep.io/" target="_blank" rel="noopener noreferrer">
            Misty Step<span className="sr-only"> (opens in a new tab)</span>
          </a>
        </p>
      </div>
    </div>
  )
}

function Strip({ who, speed }: { who: CreatureName; speed: number }) {
  const box = useRef<HTMLDivElement>(null)
  const under = useRef<HTMLCanvasElement>(null)
  const over = useRef<HTMLCanvasElement>(null)
  const field = useDotField(box, under, { form: 'currents', cell: CELL, speed })

  useEffect(() => {
    const host = box.current
    const sheet = over.current
    const g = sheet?.getContext('2d')
    if (!host || !sheet || !g) return
    const still = matchMedia('(prefers-reduced-motion: reduce)')
    let creature: Creature | null = null
    let pointer: [number, number] | null = null
    let letGo: ReturnType<typeof setTimeout> | undefined
    let unit = 1
    let last = 0
    let frame = 0
    let seen = false

    const px = (x: number, y: number): [number, number] => [((x + 0.5) / world.w) * host.clientWidth, ((y + 0.5) / world.h) * host.clientHeight]
    const cell = (e: MouseEvent): [number, number] => {
      const r = host.getBoundingClientRect()
      return [((e.clientX - r.left) / r.width) * world.w, ((e.clientY - r.top) / r.height) * world.h]
    }
    const world: World = {
      w: 1,
      h: 1,
      still: still.matches,
      wake: (x, y) => field.current?.pointer(...px(x, y)),
      ripple: (x, y) => field.current?.poke(...px(x, y)),
      changed: () => draw(),
    }
    const put: Put = (x, y, color, alpha = 1) => {
      if (x < 0 || y < 0 || x >= world.w || y >= world.h) return
      // Its own dark cell first, so the currents do not show through.
      g.globalAlpha = color ? Math.min(1, alpha * 1.3) : 1
      g.fillStyle = '#050812'
      g.fillRect(x * unit, y * unit, unit, unit)
      if (!color) return
      const gap = Math.max(1, Math.round(unit * 0.16))
      g.globalAlpha = alpha
      g.fillStyle = `rgb(${color.join()})`
      g.fillRect(x * unit + gap / 2, y * unit + gap / 2, unit - gap, unit - gap)
    }
    const draw = () => {
      g.clearRect(0, 0, sheet.width, sheet.height)
      creature?.draw(put)
    }
    const tick = (now: number) => {
      creature?.step(Math.min(0.05, (now - last) / 1000), pointer)
      last = now
      draw()
      frame = requestAnimationFrame(tick)
    }
    const run = () => {
      cancelAnimationFrame(frame)
      if (!seen || still.matches) return draw()
      last = performance.now()
      frame = requestAnimationFrame(tick)
    }
    const size = () => {
      const dpr = Math.min(2, devicePixelRatio)
      unit = Math.max(1, Math.round((CELL - (host.clientWidth < 640 ? 0.5 : 0)) * dpr))
      const w = Math.ceil((host.clientWidth * dpr) / unit)
      const h = Math.ceil((host.clientHeight * dpr) / unit)
      if (!host.clientWidth || (w === world.w && h === world.h && creature)) return
      world.w = w
      world.h = h
      sheet.width = w * unit
      sheet.height = h * unit
      creature = CREATURES[who](world)
      run()
    }
    const motion = () => {
      world.still = still.matches
      creature = CREATURES[who](world)
      run()
    }
    const move = (e: PointerEvent) => {
      clearTimeout(letGo)
      pointer = cell(e)
    }
    const leave = () => {
      pointer = null
    }
    // A finger that has lifted is still where the creature was going, for a moment.
    const lift = (e: PointerEvent) => {
      if (e.pointerType === 'mouse') return
      clearTimeout(letGo)
      letGo = setTimeout(leave, 900)
    }
    const press = (e: MouseEvent) => {
      if (!still.matches) creature?.press(...cell(e))
    }

    const sizes = new ResizeObserver(size)
    sizes.observe(host)
    const sight = new IntersectionObserver((entries) => {
      seen = latestEntry(entries).isIntersecting
      run()
    })
    sight.observe(host)
    const stop = new AbortController()
    const on = { signal: stop.signal }
    still.addEventListener('change', motion, on)
    host.addEventListener('pointermove', move, on)
    host.addEventListener('pointerdown', move, on)
    host.addEventListener('pointerup', lift, on)
    host.addEventListener('pointerleave', (e) => e.pointerType === 'mouse' && leave(), on)
    host.addEventListener('pointercancel', leave, on)
    host.addEventListener('click', press, on)
    return () => {
      stop.abort()
      cancelAnimationFrame(frame)
      clearTimeout(letGo)
      sizes.disconnect()
      sight.disconnect()
    }
  }, [who, field])

  return (
    <div ref={box} aria-hidden="true" className={styles.strip}>
      <div className={styles.fieldBox}>
        <canvas ref={under} className={styles.field} />
      </div>
      <canvas ref={over} className={styles.creature} />
    </div>
  )
}
