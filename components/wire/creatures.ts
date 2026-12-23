import { DINO_FRAMES } from '@/components/features/dino/sprite'

/** Who lives in the footer's dots: the build loop's light, the site's dino, or the n8 logo. */
export type CreatureName = 'light' | 'dino' | 'logo'
export type Color = readonly [number, number, number]
export type Point = [number, number]

/** The grid of dots, in cells. */
export interface World {
  w: number
  h: number
  /** Hold still (reduced motion). */
  still: boolean
  /** Wake the field's dots around a cell. */
  wake(x: number, y: number): void
  /** Send a ring out through the field from a cell. */
  ripple(x: number, y: number): void
  /** Something arrived late (the logo's picture): draw again. */
  changed(): void
}
/** Paints one cell; a null color clears it. */
export type Put = (x: number, y: number, color: Color | null, alpha?: number) => void
export interface Creature {
  step(dt: number, pointer: Point | null): void
  draw(put: Put): void
  press(x: number, y: number): void
}

export const CYAN: Color = [103, 232, 249]
export const WHITE: Color = [236, 254, 255]
export const rand = (a: number, b: number) => a + Math.random() * (b - a)
export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))

/** The build loop's light, loose in the dots: it runs in straight lines and square corners. */
export function light(world: World): Creature {
  let x = Math.round(world.w * 0.2)
  let y = Math.round(world.h * 0.6)
  let dir: Point = [1, 0]
  let run = 0
  let owed = 0
  let goal: Point | null = null
  let rings: { x: number; y: number; t: number }[] = []
  const aim = (): Point => [Math.round(rand(3, world.w - 4)), Math.round(rand(4, world.h - 4))]
  let roam = aim()
  const trail: Point[] = world.still ? Array.from({ length: 24 }, (_, i): Point => [x - i, y]) : []
  return {
    step(dt, pointer) {
      owed += dt * (goal ? 95 : 52)
      while (owed >= 1) {
        owed--
        const to: Point = goal ?? (pointer ? [Math.round(pointer[0]), Math.round(pointer[1])] : roam)
        const dx = clamp(to[0], 2, world.w - 3) - x
        const dy = clamp(to[1], 2, world.h - 3) - y
        if (Math.abs(dx) < 2 && Math.abs(dy) < 2) {
          if (goal) {
            world.ripple(x, y)
            rings.push({ x, y, t: 0 })
            goal = null
            roam = aim()
          } else if (!pointer) roam = aim()
          else if (run > 3) {
            dir = [dir[1], -dir[0]]
            run = 0
          }
        } else if (run > 4 || dir[0] * dx + dir[1] * dy <= 0) {
          const next: Point = Math.abs(dx) >= Math.abs(dy) ? [Math.sign(dx), 0] : [0, Math.sign(dy)]
          if (next[0] !== dir[0] || next[1] !== dir[1]) {
            dir = next
            run = 0
          }
        }
        x = clamp(x + dir[0], 1, world.w - 2)
        y = clamp(y + dir[1], 1, world.h - 2)
        run++
        trail.unshift([x, y])
        if (trail.length > 64) trail.pop()
      }
      for (const r of rings) r.t += dt
      rings = rings.filter((r) => r.t < 0.7)
      world.wake(x, y)
    },
    draw(put) {
      for (let i = trail.length - 1; i >= 0; i--) put(...trail[i], i < 3 ? WHITE : CYAN, (1 - i / 64) ** 1.4)
      for (const [i, j] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) put(x + i, y + j, CYAN, 0.6)
      for (const r of rings)
        for (let a = 0; a < 40; a++)
          put(Math.round(r.x + Math.cos(a / 6.37) * r.t * 22), Math.round(r.y + Math.sin(a / 6.37) * r.t * 22), WHITE, 1 - r.t / 0.7)
    },
    press(px, py) {
      goal = [Math.round(px), Math.round(py)]
      run = 9
    },
  }
}

/** The site's own dino: it walks about, runs to the pointer and hops at a press. */
function dino(world: World): Creature {
  let x = world.w * (world.still ? 0.45 : 0.15)
  let goal = world.w * 0.8
  let up = 0
  let vy = 0
  let face = 1
  let stride = 0
  let moving = true
  let rest = 0
  return {
    step(dt, pointer) {
      const d = (pointer ? pointer[0] : goal) - (x + 8)
      moving = Math.abs(d) > 3
      if (pointer) rest = 0
      if (moving && rest <= 0) {
        face = Math.sign(d)
        x = clamp(x + face * dt * (pointer ? 42 : 17), 0, world.w - 16)
        stride += dt * (pointer ? 13 : 7)
        // At the edge it cannot get closer, so it has arrived.
        if (!pointer && (x === 0 || x === world.w - 16)) goal = x + 8
      } else if (!pointer) {
        rest = rest > 0 ? rest - dt : 1.4
        if (rest <= 0.02) {
          goal = goal > world.w / 2 ? world.w * rand(0.08, 0.35) : world.w * rand(0.65, 0.92)
          rest = 0
        }
      }
      if (up > 0 || vy > 0) {
        vy -= 118 * dt
        up += vy * dt
        if (up <= 0) {
          up = 0
          vy = 0
          world.ripple(x + 8, world.h - 3)
        }
      }
      world.wake(x + 8, world.h - 8)
    },
    draw(put) {
      const rows = DINO_FRAMES[up > 0 ? 'hop' : moving && Math.floor(stride) % 2 ? 'stepB' : 'stepA']
      const top = Math.round(world.h - 15 - up)
      const left = Math.round(x)
      rows.forEach((row, j) => {
        for (let i = 0; i < 16; i++) {
          const c = row[face > 0 ? i : 15 - i]
          if (c === '#') put(left + i, top + j, CYAN)
          else if (c === 'w') put(left + i, top + j, WHITE)
          else if (c === 'e') put(left + i, top + j, null)
        }
      })
    },
    press(px) {
      rest = 0
      if (up > 0) return
      vy = 46
      up = 0.01
      face = px > x + 8 ? 1 : -1
    },
  }
}

/** The n8 logo, held together by springs: the pointer pushes through it and a press bursts it. */
function logo(world: World): Creature {
  const bits: { hx: number; hy: number; x: number; y: number; u: number; v: number; color: Color }[] = []
  let t = 0
  const home = (): Point => [world.w * (0.5 + 0.26 * Math.sin(t * 0.35)), world.h * 0.5 + Math.sin(t * 1.1) * 1.4]
  const img = new Image()
  img.onload = () => {
    const h = clamp(Math.round(world.h * 0.66), 14, 26)
    const w = Math.round((h * img.width) / img.height)
    const sheet = document.createElement('canvas')
    sheet.width = w
    sheet.height = h
    const g = sheet.getContext('2d')
    if (!g) return
    g.imageSmoothingQuality = 'high'
    g.drawImage(img, 0, 0, w, h)
    const d = g.getImageData(0, 0, w, h).data
    const [cx, cy] = home()
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = 4 * (y * w + x)
        if (d[i + 3] <= 130) continue
        const hx = x - w / 2
        const hy = y - h / 2
        bits.push({ hx, hy, x: world.still ? cx + hx : rand(0, world.w), y: world.still ? cy + hy : rand(0, world.h), u: 0, v: 0, color: [d[i], d[i + 1], d[i + 2]] })
      }
    world.changed()
  }
  img.src = '/brand/n8-monogram.webp'
  return {
    step(dt, pointer) {
      t += dt
      const [cx, cy] = home()
      for (const b of bits) {
        let ax = (cx + b.hx - b.x) * 42 - b.u * 8.5
        let ay = (cy + b.hy - b.y) * 42 - b.v * 8.5
        if (pointer) {
          const dx = b.x - pointer[0]
          const dy = b.y - pointer[1]
          const q = Math.hypot(dx, dy)
          if (q < 8) {
            ax += (dx / (q + 0.4)) * (8 - q) * 120
            ay += (dy / (q + 0.4)) * (8 - q) * 120
          }
        }
        b.u += ax * dt
        b.v += ay * dt
        b.x += b.u * dt
        b.y += b.v * dt
      }
      world.wake(cx, cy)
    },
    draw(put) {
      for (const b of bits) put(Math.round(b.x), Math.round(b.y), b.color)
    },
    press(px, py) {
      world.ripple(px, py)
      const [cx, cy] = home()
      for (const b of bits) {
        const dx = b.x - cx
        const dy = b.y - cy
        const q = Math.hypot(dx, dy) + 1
        b.u += (dx / q) * rand(90, 210)
        b.v += (dy / q) * rand(60, 150)
      }
    },
  }
}

export const CREATURES: Record<CreatureName, (world: World) => Creature> = { light, dino, logo }
