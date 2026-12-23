import { DINO_COLS, DINO_ROWS } from '@/components/features/dino/sprite'

export interface Box {
  left: number
  top: number
  right: number
  bottom: number
}

/** Where the dots may gather on the cover, in cells. */
export interface Places {
  /** The n8 mark: its center and its height. */
  mark: { x: number; y: number; h: number }
  /** The dino: how many dots make one of its pixels, the ground under it, and how far it may walk (its left edge). */
  dino: { k: number; floor: number; from: number; to: number }
  /** The two never share a place, so a still picture can show both. */
  apart: boolean
}

/** The n8 mark's width over its height. */
export const MARK_SHAPE = 1086 / 826

/** Finds the free places around the words: at their sides on a wide screen, under them on a narrow one. */
export function placesAround(w: number, h: number, words: Box, links: Box): Places {
  const side = Math.min(words.left, w - words.right)
  const wide = side > 30 && w > h
  if (wide) {
    const mark = Math.min((side * 0.66) / MARK_SHAPE, h * 0.4, 62)
    const k = Math.max(1, Math.floor(Math.min((side * 0.5) / DINO_COLS, (h * 0.26) / DINO_ROWS, 4)))
    return {
      mark: { x: w - side * 0.45, y: Math.min(h * 0.6, links.top - 3 - mark / 2), h: mark },
      dino: { k, floor: h - 1, from: side * 0.12, to: Math.max(side * 0.12, side * 0.94 - k * DINO_COLS) },
      apart: true,
    }
  }
  const room = links.top - words.bottom
  const mark = Math.min(room * 0.6, (w * 0.5) / MARK_SHAPE, 62)
  const k = Math.max(1, Math.floor(Math.min((w * 0.45) / DINO_COLS, (room * 0.62) / DINO_ROWS, 4)))
  return {
    mark: { x: w / 2, y: words.bottom + room * 0.56, h: mark },
    dino: { k, floor: links.top - 4, from: w * 0.06, to: w * 0.94 - k * DINO_COLS },
    apart: false,
  }
}
