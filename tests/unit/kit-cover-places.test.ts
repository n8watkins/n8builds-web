import { describe, expect, it } from 'vitest'
import { DINO_COLS, DINO_ROWS } from '@/components/features/dino/sprite'
import { MARK_SHAPE, placesAround, type Box } from '@/components/kit-cover/places'

const apart = (a: Box, b: Box) => a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top

describe("where the kit cover's dots gather", () => {
  // The screen, the words and the links in the corner as the page lays them out, in px.
  for (const [w, h, words, links] of [
    [320, 640, [20, 230, 300, 409], [94, 588, 308, 632]],
    [390, 844, [51, 325, 339, 519], [164, 792, 378, 836]],
    [844, 390, [233, 125, 611, 267], [590, 338, 820, 382]],
    [1366, 768, [390, 280, 977, 492], [1108, 708, 1346, 752]],
    [1920, 1000, [667, 396, 1254, 608], [1662, 940, 1900, 984]],
    [2490, 1250, [952, 520, 1539, 733], [2232, 1190, 2470, 1234]],
  ] as const) {
    it(`keeps the mark and the dino on the screen and off the words at ${w}x${h}`, () => {
      const cell = w < 640 ? 4.5 : 5
      const box = ([left, top, right, bottom]: readonly number[]): Box => ({ left: left / cell, top: top / cell, right: right / cell, bottom: bottom / cell })
      const [W, H] = [w / cell, h / cell]
      const { mark, dino, apart: both } = placesAround(W, H, box(words), box(links))
      const half = (mark.h * MARK_SHAPE) / 2
      const logo = { left: mark.x - half, top: mark.y - mark.h / 2, right: mark.x + half, bottom: mark.y + mark.h / 2 }
      const walk = { left: dino.from, top: dino.floor - DINO_ROWS * dino.k, right: dino.to + DINO_COLS * dino.k, bottom: dino.floor }
      for (const place of [logo, walk]) {
        expect(place.left).toBeGreaterThanOrEqual(0)
        expect(place.right).toBeLessThanOrEqual(W)
        expect(place.bottom).toBeLessThanOrEqual(H)
        expect(apart(place, box(words))).toBe(true)
        expect(apart(place, box(links))).toBe(true)
      }
      if (both) expect(apart(logo, walk)).toBe(true)
      // Big enough to know what it is.
      expect(mark.h).toBeGreaterThanOrEqual(18)
    })
  }
})
