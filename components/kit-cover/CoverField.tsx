'use client'
import { useEffect, useRef } from 'react'
import type { Color, Creature, Point, Put, World } from '@/components/wire/creatures'
import { useDotField } from '@/components/wire/useDotField'
import styles from './CoverField.module.css'
import { gathering } from './gathering'
import { placesAround, type Box } from './places'

/** A cell of the grid on the screen, and how many of the canvas's own pixels draw it. */
const CELL = 5
const UNIT = 5
/** Finer lines than the footer's for a whole screen, nearly all in blue: the cyan is the light's and its shapes'. */
const LOOK = { count: 9, balance: -0.7, lens: 0.6 }

/**
 * The cover's background: Manaburn's dots over the whole screen, and in them the site's loose light, the n8 mark and
 * the dino (gathering.ts). Decoration only. It listens on the cover itself and never takes a tap, a scroll or a link;
 * it rests in a hidden tab, and stands still under reduced motion.
 */
export default function CoverField() {
  const box = useRef<HTMLDivElement>(null)
  const under = useRef<HTMLCanvasElement>(null)
  const over = useRef<HTMLCanvasElement>(null)
  const field = useDotField(box, under, { form: 'currents', cell: CELL, speed: 0.35, look: LOOK, needsCard: true })

  useEffect(() => {
    const host = box.current
    const cover = host?.parentElement
    const sheet = over.current
    const g = sheet?.getContext('2d')
    if (!host || !cover || !sheet || !g) return
    const still = matchMedia('(prefers-reduced-motion: reduce)')
    const navy = getComputedStyle(host).getPropertyValue('--color-darkBlue')
    const inks = new Map<Color, string>()
    const picture = cover.querySelector<HTMLImageElement>('h1 img')
    let creature: Creature | null = null
    let pointer: Point | null = null
    let letGo: ReturnType<typeof setTimeout> | undefined
    let last = 0
    let frame = 0

    const px = (x: number, y: number): Point => [((x + 0.5) / world.w) * host.clientWidth, ((y + 0.5) / world.h) * host.clientHeight]
    const cell = (x: number, y: number): Point => {
      const r = host.getBoundingClientRect()
      return [((x - r.left) / r.width) * world.w, ((y - r.top) / r.height) * world.h]
    }
    const world: World = {
      w: 0,
      h: 0,
      still: still.matches,
      wake: (x, y) => field.current?.pointer(...px(x, y)),
      ripple: (x, y) => field.current?.poke(...px(x, y)),
      changed: () => draw(),
    }
    const put: Put = (x, y, color, alpha = 1) => {
      if (x < 0 || y < 0 || x >= world.w || y >= world.h) return
      // Its own dark cell first, so the currents do not show through.
      g.globalAlpha = color ? Math.min(1, alpha * 1.3) : 1
      g.fillStyle = navy
      g.fillRect(x * UNIT, y * UNIT, UNIT, UNIT)
      if (!color) return
      let ink = inks.get(color)
      if (!ink) inks.set(color, (ink = `rgb(${color.join()})`))
      g.globalAlpha = alpha
      g.fillStyle = ink
      g.fillRect(x * UNIT, y * UNIT, UNIT - 1, UNIT - 1)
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
      if (document.hidden) return
      if (still.matches) return draw()
      last = performance.now()
      frame = requestAnimationFrame(tick)
    }
    /** What an element covers, in cells. */
    const covers = (selector: string): Box => {
      const all = [...cover.querySelectorAll(selector)].map((el) => el.getBoundingClientRect())
      const [left, top] = cell(Math.min(...all.map((r) => r.left)), Math.min(...all.map((r) => r.top)))
      const [right, bottom] = cell(Math.max(...all.map((r) => r.right)), Math.max(...all.map((r) => r.bottom)))
      return { left, top, right, bottom }
    }
    const cast = () => {
      // The logo can load before the first measurement, which casts by itself.
      if (!world.w) return
      world.still = still.matches
      const ready = picture?.complete && picture.naturalWidth > 0 ? picture : null
      creature = gathering(world, placesAround(world.w, world.h, covers('main > *'), covers('footer nav')), ready)
      run()
    }
    const size = () => {
      // The same grid as the field under it.
      const dpr = Math.min(3, devicePixelRatio)
      const dots = Math.max(1, Math.round((CELL - (host.clientWidth < 640 ? 0.5 : 0)) * dpr))
      const w = Math.ceil((host.clientWidth * dpr) / dots)
      const h = Math.ceil((host.clientHeight * dpr) / dots)
      if (!host.clientWidth || (w === world.w && h === world.h)) return
      world.w = w
      world.h = h
      sheet.width = w * UNIT
      sheet.height = h * UNIT
      cast()
    }
    const lead = (x: number, y: number) => {
      clearTimeout(letGo)
      pointer = cell(x, y)
    }
    const leave = () => {
      pointer = null
    }

    const sizes = new ResizeObserver(size)
    sizes.observe(host)
    const stop = new AbortController()
    const on = { signal: stop.signal, passive: true }
    if (picture && !picture.complete) picture.addEventListener('load', cast, on)
    still.addEventListener('change', cast, on)
    document.addEventListener('visibilitychange', run, on)
    cover.addEventListener('pointermove', (e) => e.pointerType !== 'touch' && lead(e.clientX, e.clientY), on)
    cover.addEventListener('pointerleave', leave, on)
    // Touch events, not pointer ones: they keep coming when the browser takes the finger for a scroll.
    const touch = ({ touches: [finger] }: TouchEvent) => lead(finger.clientX, finger.clientY)
    cover.addEventListener('touchstart', touch, on)
    cover.addEventListener('touchmove', touch, on)
    // Where a finger lifted is still where the light was going, for a moment.
    const lift = () => {
      clearTimeout(letGo)
      letGo = setTimeout(leave, 900)
    }
    cover.addEventListener('touchend', lift, on)
    cover.addEventListener('touchcancel', lift, on)
    cover.addEventListener('click', (e) => {
      if (!still.matches && !(e.target as Element).closest('a')) creature?.press(...cell(e.clientX, e.clientY))
    }, on)
    return () => {
      stop.abort()
      cancelAnimationFrame(frame)
      clearTimeout(letGo)
      sizes.disconnect()
    }
  }, [field])

  return (
    <div ref={box} aria-hidden="true" data-cover-field="" className={styles.field}>
      <canvas ref={under} className={styles.currents} />
      <canvas ref={over} className={styles.show} />
    </div>
  )
}
