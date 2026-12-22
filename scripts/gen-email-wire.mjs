// Generates the moving line in the newsletter email's header (lib/newsletter/digestEmail.ts):
// public/email/notions-wire.gif, and notions-wire.png, the same line at rest.
// Run: node scripts/gen-email-wire.mjs
//
// It is the wire under the site's section headings (components/wire/wire.css): a dim line hooked
// down from the icon, and one light that runs along it, then rests. Email has no CSS animation
// everywhere, so here it is a GIF:
// - The first frame is the line at rest, since some Outlook versions show only that one.
// - The background is transparent, so there is no box on the navy or on a client that lightens it.
//   GIF pixels are on or off, so the soft edges are mixed with the email's navy.
// - Drawn at 2x. The email stretches it across the column at a fixed height, so on a phone only its
//   length changes, never its thickness.
import sharp from 'sharp'

const SCALE = 2
/** Display size, as WIRE in lib/newsletter/digestEmail.ts. */
const [W, H] = [552, 20]
const PAGE = [5, 8, 18] // #050812, NAVY.page
const LIGHT = [34, 211, 238] // #22d3ee, --wire
const HOT = [207, 250, 254] // cyan-100, the light's head

// The path: down from the icon's middle (x), round a corner, along at y.
const X = 20
const Y = 10
const R = 7
const DOWN = Y - R
const ROUND = (Math.PI / 2) * R
const LENGTH = DOWN + ROUND + (W - X - R)

const FRAME_MS = 40
const RUN_FRAMES = 52
const FIRST_MS = 900
const REST_MS = 3200
const TAIL = 120
/**
 * Nothing is drawn fainter than this: on the navy it would hardly show, but where a client turns the
 * navy light it would be a dark smudge. The line itself fades out by gaps instead, so it ends softly
 * on any background.
 */
const FAINTEST = 0.16
const GAPS = [0.06, 0.56, 0.31, 0.81, 0.19, 0.69, 0.44, 0.94]

const clamp = (n) => Math.min(1, Math.max(0, n))
/** Distance to the path, and how far along it the nearest point is. */
function onPath(x, y) {
  if (x >= X + R) return { d: Math.abs(y - Y), s: DOWN + ROUND + (x - X - R) }
  if (y <= DOWN) return { d: Math.abs(x - X), s: y }
  const dx = X + R - x
  const dy = y - DOWN
  return { d: Math.abs(Math.hypot(dx, dy) - R), s: DOWN + Math.atan2(dy, dx) * R }
}

/** One frame as RGBA; `head` is the light's place along the path, null at rest. */
function draw(head, { soft }) {
  const [w, h] = [W * SCALE, H * SCALE]
  const out = Buffer.alloc(w * h * 4)
  for (let py = 0; py < h; py++) {
    for (let px = 0; px < w; px++) {
      const x = (px + 0.5) / SCALE
      const { d, s } = onPath(x, (py + 0.5) / SCALE)
      const line = (width) => clamp((width / 2 - d) * SCALE + 0.5)
      // Brighter by the icon, gone by the column's edge.
      const fade = clamp((W - x) / (W * 0.45))
      const wire = line(1) * (0.3 + 0.5 * Math.exp(-s / 110))
      let lit = 0
      if (head !== null) lit = s > head ? Math.exp(-(((s - head) / 5) ** 2)) : clamp(1 - (head - s) / TAIL) ** 1.6
      const core = line(1.5) * lit
      const glow = 0.4 * lit * Math.exp(-((d / 2.3) ** 2))
      const a = (1 - (1 - wire) * (1 - core) * (1 - glow)) * fade
      const hot = core * lit ** 4 * 0.7
      const color = LIGHT.map((c, i) => c + (HOT[i] - c) * hot)
      const at = (py * w + px) * 4
      if (soft) {
        color.forEach((c, i) => (out[at + i] = Math.round(c)))
        out[at + 3] = Math.round(a * 255)
      } else if (line(1) > 0 ? a / FAINTEST > GAPS[px % GAPS.length] : a >= FAINTEST) {
        const mix = Math.max(a, FAINTEST)
        color.forEach((c, i) => (out[at + i] = Math.round(c * mix + PAGE[i] * (1 - mix))))
        out[at + 3] = 255
      }
    }
  }
  return out
}

/** Slow away from the icon, steady, then out past the end with its tail. */
const ease = (t) => t * t * (3 - 2 * t) * 0.6 + t * 0.4
const heads = Array.from({ length: RUN_FRAMES }, (_, i) => ease((i + 1) / (RUN_FRAMES + 1)) * (LENGTH + TAIL * 0.6))
const frames = [null, ...heads, null]
const delay = [FIRST_MS, ...heads.map(() => FRAME_MS), REST_MS]
const size = { width: W * SCALE, height: H * SCALE, channels: 4 }

const gif = await sharp(Buffer.concat(frames.map((head) => draw(head, { soft: false }))), {
  raw: { ...size, height: size.height * frames.length, pageHeight: size.height },
})
  .gif({ loop: 0, delay, colours: 48, dither: 0, effort: 10 })
  .toFile('public/email/notions-wire.gif')
const still = await sharp(draw(null, { soft: true }), { raw: size }).png({ compressionLevel: 9 }).toFile('public/email/notions-wire.png')

console.log(`wrote public/email/notions-wire.gif: ${(gif.size / 1024).toFixed(1)} KB, ${frames.length} frames, ${delay.reduce((a, b) => a + b) / 1000}s a loop`)
console.log(`wrote public/email/notions-wire.png: ${(still.size / 1024).toFixed(1)} KB`)
