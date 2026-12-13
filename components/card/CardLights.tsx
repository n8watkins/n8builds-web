'use client'
import { useEffect, useRef } from 'react'
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion'
import { CELL, COLS } from './cardGrid'

type Dir = readonly [number, number]
const DIRS: Dir[] = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
]

interface Light {
  /** The grid corners it has passed, oldest first; the last one is the corner it left. */
  path: [number, number][]
  dir: Dir
  /** How far past that corner the head is, in px. */
  along: number
  speed: number
  /** Trail length in px. */
  trail: number
  /** Corners it may still pass before it fades by itself. */
  left: number
  born: number
  /** When it started to fade out, or 0. */
  dying: number
}

const STEP = 2.5 // px between samples along a trail: small enough that the fade has no visible steps
const FADE_IN = 260
const FADE_OUT = 520
const between = (min: number, max: number) => min + Math.random() * (max - min)

/**
 * How opaque a computed color is, 0 to 1. Browsers write the alpha last, as
 * "rgba(r, g, b, a)" or "oklch(l c h / a)", and leave it out when it is 1.
 */
function opacityOf(color: string): number {
  if (color === 'transparent') return 0
  const alpha = color.startsWith('rgba(') ? /,\s*([\d.]+)\)$/.exec(color) : /\/\s*([\d.]+%?)\)$/.exec(color)
  if (!alpha) return 1
  return alpha[1].endsWith('%') ? parseFloat(alpha[1]) / 100 : Number(alpha[1])
}

/** A soft round dot, stamped along a trail as its glow: even, with no bands of its own. */
function glowSprite(radius: number, dpr: number) {
  const size = Math.ceil(radius * 2 * dpr)
  const sprite = document.createElement('canvas')
  sprite.width = sprite.height = size
  const ctx = sprite.getContext('2d')!
  const fill = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  fill.addColorStop(0, 'rgba(34,211,238,1)')
  fill.addColorStop(0.35, 'rgba(34,211,238,0.42)')
  fill.addColorStop(1, 'rgba(34,211,238,0)')
  ctx.fillStyle = fill
  ctx.fillRect(0, 0, size, size)
  return sprite
}

/**
 * The lights that run along the card backdrop's grid lines (owner,
 * 2026-12-08). Drawn on a canvas so each one is a single smooth fade, bright
 * at the head and thinning to nothing, with an even glow. Every light picks
 * its own way: a random start, a random speed, random turns at the corners,
 * at irregular moments. It only travels on lines that are in the open: never
 * under a button, a tile, the form, the portrait or a QR code (anything
 * solid, or marked data-card-block). When it runs out of open line it shrinks
 * and fades where it is. Off under reduced motion; paused while the tab is
 * hidden and while the canvas is off screen.
 *
 * Also the backdrop of the home page hero's preview (components/sections/HeroV2.tsx):
 * there the blocks are looked for inside the nearest `[data-lights-root]`
 * instead of the whole `main`, and `dim` and `most` make the lights quieter.
 */
export default function CardLights({
  dim = 1,
  most = 7,
  field,
}: {
  /** Scales every light's brightness (1 = the card's). */
  dim?: number
  /** The most lights at once (7 = the card's). */
  most?: number
  /**
   * Keeps every light inside an ellipse, in fractions of the canvas: centered
   * at (cx, cy) with radii rx (at least rxMin px) and ry, scaled by `lights` (the hero's faded
   * grid, components/sections/HeroField.ts). Without it they use the whole canvas.
   */
  field?: { cx: number; cy: number; rx: number; rxMin: number; ry: number; lights: number }
} = {}) {
  const ref = useRef<HTMLCanvasElement>(null)
  const reduceMotion = usePrefersReducedMotion()
  const { cx = 0.5, cy = 0.5, rx = 0, rxMin = 0, ry = 0, lights: reach = 0 } = field ?? {}

  useEffect(() => {
    const canvas = ref.current
    const main = canvas?.closest<HTMLElement>('[data-lights-root]') ?? canvas?.closest('main')
    if (!canvas || !main || reduceMotion) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    // Phones report 2.6 to 3.5; 2 is sharp enough for a thin line and keeps the canvas light.
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const GLOW = 9
    const sprite = glowSprite(GLOW, dpr)
    let width = 0
    let height = 0
    let left = 0 // x of grid column 0
    let blocks: DOMRect[] = []
    let max = 3
    const lights: Light[] = []

    const inBlock = (x: number, y: number) => blocks.some((b) => x > b.left - 3 && x < b.right + 3 && y > b.top - 3 && y < b.bottom + 3)
    /** True inside the field's ellipse, or anywhere when there is no field. */
    const inField = (x: number, y: number) =>
      !rx || ((x - cx * width) / Math.max(rx * width, rxMin)) ** 2 + ((y - cy * height) / (ry * height)) ** 2 <= reach * reach
    const px = (col: number, row: number): [number, number] => [left + col * CELL, row * CELL + 0.5]
    /** True if the grid line from this corner one cell along `dir` is on the canvas, in the field and under nothing. */
    const open = (col: number, row: number, [dx, dy]: Dir) => {
      const [x, y] = px(col, row)
      const midX = x + dx * CELL * 0.5
      const midY = y + dy * CELL * 0.5
      if (midX < 0 || midX > width || midY < 0 || midY > height) return false
      // The ellipse is convex: a line with both ends in it lies wholly in it.
      if (!inField(x, y) || !inField(x + dx * CELL, y + dy * CELL)) return false
      for (const f of [0.08, 0.5, 0.92]) if (inBlock(x + dx * CELL * f, y + dy * CELL * f)) return false
      return true
    }

    const measure = () => {
      const box = canvas.getBoundingClientRect()
      width = box.width
      height = box.height
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      left = width / 2 - (COLS * CELL) / 2 + 0.5
      const wide = window.matchMedia('(min-width: 640px)').matches
      blocks = []
      for (const el of main.querySelectorAll<HTMLElement>('a, button, form, [role="status"], [data-card-block]')) {
        const mark = el.dataset.cardBlock
        let solid = mark === '' || (mark === 'sm' && wide)
        if (mark === undefined) {
          // Solid means an opaque enough background color; see-through header links are not blocks.
          solid = opacityOf(getComputedStyle(el).backgroundColor) >= 0.5
        }
        if (!solid) continue
        const r = el.getBoundingClientRect()
        if (r.width && r.height) blocks.push(new DOMRect(r.left - box.left, r.top - box.top, r.width, r.height))
      }
      // How many lights at once: by how much open line there is to run on.
      let free = 0
      const rows = Math.ceil(height / CELL)
      for (let col = 0; col <= COLS; col++) for (let row = 0; row <= rows; row++) for (const dir of [DIRS[0], DIRS[2]]) if (open(col, row, dir)) free++
      max = free < 6 ? 0 : Math.min(most, Math.max(2, Math.round(free / 24)))
      // A light the layout just covered, or that a resize left outside the field, fades out where it is.
      const now = performance.now()
      for (const light of lights) {
        const [x, y] = head(light)
        if (!light.dying && (inBlock(x, y) || !inField(x, y))) light.dying = now
      }
    }

    const head = (light: Light): [number, number] => {
      const [col, row] = light.path[light.path.length - 1]
      const [x, y] = px(col, row)
      return [x + light.dir[0] * light.along, y + light.dir[1] * light.along]
    }

    const spawn = (now: number) => {
      const rows = Math.ceil(height / CELL)
      const firstCol = Math.floor(-left / CELL)
      const lastCol = Math.ceil((width - left) / CELL)
      for (let tries = 0; tries < 30; tries++) {
        const col = firstCol + Math.floor(Math.random() * (lastCol - firstCol + 1))
        const row = Math.floor(Math.random() * (rows + 1))
        const ways = DIRS.filter((dir) => open(col, row, dir))
        if (!ways.length) continue
        lights.push({
          path: [[col, row]],
          dir: ways[Math.floor(Math.random() * ways.length)],
          along: 0,
          speed: between(190, 430),
          trail: between(80, 170),
          left: Math.round(between(4, 18)),
          born: now,
          dying: 0,
        })
        return
      }
    }

    /** Moves a light on by `dt` seconds, choosing a way at each corner it reaches. */
    const advance = (light: Light, dt: number, now: number) => {
      if (light.dying) return
      light.along += light.speed * dt
      while (light.along >= CELL && !light.dying) {
        light.along -= CELL
        const [col, row] = light.path[light.path.length - 1]
        const at: [number, number] = [col + light.dir[0], row + light.dir[1]]
        light.path.push(at)
        if (light.path.length > 12) light.path.shift()
        light.left--
        const ways = DIRS.filter(([dx, dy]) => !(dx === -light.dir[0] && dy === -light.dir[1]) && open(at[0], at[1], [dx, dy]))
        const straight = ways.find(([dx, dy]) => dx === light.dir[0] && dy === light.dir[1])
        const turns = ways.filter((way) => way !== straight)
        if (light.left <= 0 || !ways.length) {
          light.along = 0
          light.dying = now
        } else {
          light.dir = straight && (!turns.length || Math.random() < 0.55) ? straight : turns[Math.floor(Math.random() * turns.length)]
          // Now and then it changes pace at a corner.
          if (Math.random() < 0.2) light.speed = between(190, 430)
        }
      }
    }

    const draw = (light: Light, now: number) => {
      let life = Math.min(1, (now - light.born) / FADE_IN)
      if (light.dying) life *= Math.max(0, 1 - (now - light.dying) / FADE_OUT)
      // Only a light that has faded out is done; a new one starts at nothing and fades in.
      if (life <= 0) return !light.dying
      // A dying light's tail draws in toward its head as it fades.
      const trail = light.trail * (light.dying ? 0.35 + 0.65 * life : 1)
      // Walk back from the head along the corners it passed, one small step at a time.
      let [x, y] = head(light)
      let corner = light.path.length - 1
      let [tx, ty] = px(light.path[corner][0], light.path[corner][1])
      ctx.lineWidth = 1.2
      for (let d = 0; d < trail; d += STEP) {
        let room = Math.abs(tx - x) + Math.abs(ty - y)
        while (room < 0.01 && corner > 0) {
          corner--
          ;[tx, ty] = px(light.path[corner][0], light.path[corner][1])
          room = Math.abs(tx - x) + Math.abs(ty - y)
        }
        if (room < 0.01) break
        const step = Math.min(STEP, room)
        const nx = x + Math.sign(tx - x) * step
        const ny = y + Math.sign(ty - y) * step
        // One smooth curve: in over the first few px at the head, then a long ease out to nothing.
        const rise = Math.min(1, d / 7)
        const fall = 1 - d / trail
        const a = life * rise * rise * (3 - 2 * rise) * fall * fall
        if (a > 0.004) {
          ctx.globalAlpha = a * 0.11 * dim
          ctx.drawImage(sprite, x - GLOW, y - GLOW, GLOW * 2, GLOW * 2)
          ctx.globalAlpha = a * 0.85 * dim
          ctx.beginPath()
          ctx.moveTo(x, y)
          ctx.lineTo(nx, ny)
          ctx.stroke()
        }
        x = nx
        y = ny
      }
      return true
    }

    let frame = 0
    let last = 0
    let nextSpawn = 0
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick)
      const dt = Math.min(0.05, (now - (last || now)) / 1000)
      last = now
      if (lights.length < max && now >= nextSpawn) {
        spawn(now)
        // Irregular: mostly soon, sometimes a long pause.
        nextSpawn = now + 90 + Math.random() ** 2 * 1700
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, width, height)
      ctx.strokeStyle = 'rgb(125,231,247)'
      ctx.lineCap = 'butt'
      for (let i = lights.length - 1; i >= 0; i--) {
        advance(lights[i], dt, now)
        if (!draw(lights[i], now)) lights.splice(i, 1)
      }
      ctx.globalAlpha = 1
    }

    let onScreen = true
    const start = () => {
      if (frame || document.hidden || !onScreen) return
      last = 0
      frame = requestAnimationFrame(tick)
    }
    const stop = () => {
      cancelAnimationFrame(frame)
      frame = 0
    }
    const onVisibility = () => (document.hidden ? stop() : start())
    // Scrolled out of sight (the home page's hero), it stops drawing until it comes back.
    const sight = new IntersectionObserver((entries) => {
      onScreen = entries[entries.length - 1].isIntersecting
      if (onScreen) start()
      else stop()
    })
    sight.observe(canvas)

    measure()
    // The layout moves when the form opens or the screen turns: measure the blocks again.
    const watcher = new ResizeObserver(measure)
    watcher.observe(main)
    if (main.firstElementChild?.nextElementSibling) watcher.observe(main.firstElementChild.nextElementSibling)
    window.addEventListener('resize', measure)
    document.addEventListener('visibilitychange', onVisibility)
    start()
    return () => {
      stop()
      sight.disconnect()
      watcher.disconnect()
      window.removeEventListener('resize', measure)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [reduceMotion, dim, most, cx, cy, rx, rxMin, ry, reach])

  return <canvas ref={ref} data-card-lights="" className="absolute inset-0 size-full" />
}
