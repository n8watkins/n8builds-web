import { DINO_COLS, DINO_FRAMES, DINO_ROWS } from '@/components/features/dino/sprite'
import { clamp, CYAN, light, rand, WHITE, type Color, type Creature, type Point, type Put, type World } from '@/components/wire/creatures'
import { MARK_SHAPE, type Places } from './places'

/** One dot of a shape: its place in the shape, how far it is from it, and how lit it is. */
interface Dot {
  hx: number
  hy: number
  /** Off its place by this much, and moving this fast. */
  x: number
  y: number
  u: number
  v: number
  lit: number
  /** Its turn to come or go, in seconds. */
  wait: number
  color: Color
}
interface Shape {
  dots: Dot[]
  /** How long it stays. */
  stay: number
  /** Where its middle is now. */
  at(): Point
  /** Where its dots' places are counted from. */
  from(): Point
  /** Its half width and half height. */
  half: Point
  step(dt: number): void
  press(): void
  draw(put: Put): void
}

const dot = (hx: number, hy: number, color: Color): Dot => ({ hx, hy, x: 0, y: 0, u: 0, v: 0, lit: 1, wait: 0, color })

/** The n8 mark, read from the picture beside the kit's name. */
function mark(picture: HTMLImageElement, { x, y, h: height }: Places['mark']): Shape {
  const h = Math.round(height)
  const w = Math.round(h * MARK_SHAPE)
  const sheet = document.createElement('canvas')
  sheet.width = w
  sheet.height = h
  const g = sheet.getContext('2d', { willReadFrequently: true })
  const dots: Dot[] = []
  if (g) {
    g.imageSmoothingQuality = 'high'
    g.drawImage(picture, 0, 0, w, h)
    const d = g.getImageData(0, 0, w, h).data
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) {
        const o = 4 * (j * w + i)
        if (d[o + 3] > 130) dots.push(dot(i - w / 2, j - h / 2, [d[o], d[o + 1], d[o + 2]]))
      }
  }
  let t = 0
  const at = (): Point => [x, y + Math.sin(t * 0.9) * 1.2]
  return {
    dots,
    stay: 6.5,
    half: [w / 2, h / 2],
    at,
    from: at,
    step: (dt) => {
      t += dt
    },
    press() {
      for (const b of dots) {
        const q = Math.hypot(b.hx, b.hy) + 1
        b.u += (b.hx / q) * rand(90, 260)
        b.v += (b.hy / q) * rand(70, 220)
      }
    },
    draw(put) {
      const [cx, cy] = at()
      for (const b of dots) if (b.lit > 0.03) put(Math.round(cx + b.hx + b.x), Math.round(cy + b.hy + b.y), b.color, b.lit)
    },
  }
}

/** The site's dino, k dots to a pixel: it walks its stretch of ground and hops at a press. */
function dino(world: World, { k, floor, from, to }: Places['dino']): Shape {
  const pixels = (rows: string[]) =>
    rows.flatMap((row, j) => [...row].flatMap((c, i) => (c === '#' || c === 'w' ? [{ i, j, color: c === 'w' ? WHITE : CYAN }] : [])))
  const frames = { stepA: pixels(DINO_FRAMES.stepA), stepB: pixels(DINO_FRAMES.stepB), hop: pixels(DINO_FRAMES.hop) }
  const dots = frames.stepA.flatMap(({ i, j, color }) => Array.from({ length: k * k }, (_, n) => dot(i * k + (n % k), j * k + Math.floor(n / k), color)))
  const holes = DINO_FRAMES.stepA.flatMap((row, j) => [...row].flatMap((c, i) => (c === 'e' ? [{ i, j }] : [])))
  let left = from + (to - from) * (world.still ? 0.5 : 0.2)
  let face = 1
  let stride = 0
  let up = 0
  let vy = 0
  let rest = 1.2
  const top = () => floor - DINO_ROWS * k - up
  return {
    dots,
    stay: 9,
    half: [(DINO_COLS * k) / 2, (DINO_ROWS * k) / 2],
    from: () => [left, top()],
    at: () => [left + (DINO_COLS * k) / 2, top() + (DINO_ROWS * k) / 2],
    step(dt) {
      if (rest > 0) rest -= dt
      else {
        left += face * dt * 8 * k
        stride += dt * 4.5
        if (left <= from || left >= to) {
          left = clamp(left, from, to)
          face = -face
          rest = 1.4
        }
      }
      if (up > 0 || vy > 0) {
        vy -= 90 * k * dt
        up += vy * dt
        if (up <= 0) {
          up = vy = 0
          world.ripple(left + (DINO_COLS * k) / 2, floor - 2)
        }
      }
    },
    press() {
      if (up === 0) vy = 34 * k
    },
    draw(put) {
      const pose = up > 0 ? 'hop' : rest <= 0 && Math.floor(stride) % 2 ? 'stepB' : 'stepA'
      const frame = frames[pose]
      const each = k * k
      const x = Math.round(left)
      const y = Math.round(top())
      // Its eye is a hole: none of the field shows in it.
      if (dots[0].lit === 1)
        for (const { i, j } of holes)
          for (let n = 0; n < each; n++) put(x + (face > 0 ? i * k + (n % k) : DINO_COLS * k - 1 - i * k - (n % k)), y + j * k + Math.floor(n / k), null)
      dots.forEach((b, n) => {
        const pixel = frame[Math.floor(n / each)]
        if (!pixel || b.lit < 0.03) return
        const i = pixel.i * k + ((n % each) % k)
        const j = pixel.j * k + Math.floor((n % each) / k)
        put(Math.round(x + (face > 0 ? i : DINO_COLS * k - 1 - i) + b.x), Math.round(y + j + b.y), pixel.color, b.lit)
      })
    },
  }
}

/** Blown away along slow curves, so dots that leave together stay a stream. */
const wind = (x: number, y: number): Point => [Math.cos(y * 0.07 + x * 0.02) * 30, Math.sin(x * 0.06 - y * 0.03) * 22 - 12]

/**
 * The cover's show: a loose light runs through the dots, and now and then it calls them together into the n8 mark
 * or the dino, which stays a while and then blows away. Standing still, whatever there is room for is there.
 */
export function gathering(world: World, places: Places, picture: HTMLImageElement | null): Creature {
  let called = false
  const lamp = light({
    ...world,
    ripple(x, y) {
      world.ripple(x, y)
      if (called) gather()
    },
  })
  const cast: Shape[] = [dino(world, places.dino)]
  // No room for even one row of it: the dino is there alone.
  if (picture && places.mark.h >= 1) cast.unshift(mark(picture, places.mark))
  let turn = 0
  let shape = cast[0]
  let act: 'coming' | 'here' | 'going' | 'away' = 'away'
  let t = 0

  const gather = () => {
    called = false
    act = 'coming'
    t = 0
    shape = cast[turn++ % cast.length]
    const reach = shape.half[1]
    for (const b of shape.dots) {
      const a = rand(0, Math.PI * 2)
      const far = rand(0.5, 2.2) * reach + 6
      Object.assign(b, { x: Math.cos(a) * far, y: Math.sin(a) * far, u: 0, v: 0, lit: 0, wait: rand(0, 0.55) })
    }
  }
  if (!world.still) gather()

  return {
    step(dt, pointer) {
      t += dt
      lamp.step(dt, pointer)
      if (act === 'away') {
        if (t > 1.2 && !called) {
          called = true
          const next = cast[turn % cast.length].at()
          lamp.press(...next)
        }
        // The light was led elsewhere on its way: they come all the same.
        if (t > 8) gather()
        return
      }
      if (act === 'coming' && t > 1.6) act = 'here'
      if (act === 'here' && t > shape.stay) {
        act = 'going'
        t = 0
        for (const b of shape.dots) b.wait = rand(0, 0.9)
      }
      if (act === 'going' && t > 2.8) {
        act = 'away'
        t = 0
        return
      }
      shape.step(act === 'here' ? dt : 0)
      const [fx, fy] = shape.from()
      const drag = Math.exp(-dt * 9)
      for (const b of shape.dots) {
        if (t < b.wait) continue
        if (act === 'going') {
          const [wx, wy] = wind(fx + b.hx + b.x, fy + b.hy + b.y)
          b.u += (wx - b.u) * dt * 3
          b.v += (wy - b.v) * dt * 3
          b.lit = Math.max(0, b.lit - dt * 0.75)
        } else {
          b.lit = Math.min(1, b.lit + dt * 2.6)
          b.u = (b.u - b.x * 50 * dt) * drag
          b.v = (b.v - b.y * 50 * dt) * drag
        }
        b.x += b.u * dt
        b.y += b.v * dt
      }
      if (!pointer || act === 'going') return
      for (const b of shape.dots) {
        const dx = fx + b.hx + b.x - pointer[0]
        const dy = fy + b.hy + b.y - pointer[1]
        const q = Math.hypot(dx, dy)
        if (q > 8) continue
        b.u += (dx / (q + 0.4)) * (8 - q) * 120 * dt
        b.v += (dy / (q + 0.4)) * (8 - q) * 120 * dt
      }
    },
    draw(put) {
      if (world.still) {
        // On a narrow screen there is room for one of them, and the light would only be a stub beside a button.
        if (!places.apart) return cast[0].draw(put)
        for (const s of cast) s.draw(put)
        lamp.draw(put)
        return
      }
      if (act !== 'away') shape.draw(put)
      lamp.draw(put)
    },
    press(x, y) {
      const [cx, cy] = shape.at()
      const near = Math.abs(x - cx) < shape.half[0] + 4 && Math.abs(y - cy) < shape.half[1] + 4
      if (near && (act === 'coming' || act === 'here')) {
        shape.press()
        world.ripple(x, y)
      } else lamp.press(x, y)
    },
  }
}
