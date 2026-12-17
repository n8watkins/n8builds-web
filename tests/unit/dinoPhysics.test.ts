import { describe, expect, it } from 'vitest'
import { MIN_HOP, hopHeight, nearestTile, nextTileEdge, support, type Span } from '@/components/features/dino/physics'

// The AI kit dino's footing (components/features/dino/physics.ts). Owner, 2026-12-17: "the dino can
// walk across empty space when it should be jumping onto the cards": it stands only on tiles, and
// every gap is crossed in an arc that clearly leaves the row.

// Two tiles 176px wide with a 40px (2.5rem) gap between them, as on a phone.
const tiles: Span[] = [
  [0, 176],
  [216, 392],
]

describe('dino physics', () => {
  it('stands only on a tile: a foot in a gap has no support', () => {
    expect(support(10, tiles)).toEqual([0, 176])
    expect(support(176, tiles)).toEqual([0, 176])
    expect(support(200, tiles)).toBeUndefined()
    expect(support(216, tiles)).toEqual([216, 392])
    expect(support(-5, tiles)).toBeUndefined()
  })

  it('a hop over a gap always rises, even with no room overhead (the phone bug: it rose 0px and walked across)', () => {
    expect(hopHeight(40, 0)).toBe(MIN_HOP)
    expect(hopHeight(40, -12)).toBe(MIN_HOP)
    expect(MIN_HOP).toBeGreaterThanOrEqual(10)
  })

  it('with room, a hop grows with the gap and stays under the room overhead', () => {
    expect(hopHeight(40, 100)).toBe(24)
    expect(hopHeight(10, 100)).toBe(12)
    expect(hopHeight(40, 18)).toBe(18)
  })

  it('the panel leaves the top row room for its tallest hop (AITechStack: 92px top padding on the tight phone page)', () => {
    // The scoreboards' band ends 36px down (top 10px + 26px) and the stage is clipped 4px under
    // it; the dino is 28px tall; a 2.5rem gap's hop rises 24px.
    const ceiling = 10 + 26 + 4
    const rowTop = 92
    expect(rowTop - 28 - ceiling).toBeGreaterThanOrEqual(hopHeight(40, Infinity))
  })

  it('finds the next tile ahead in either direction, to hop to', () => {
    expect(nextTileEdge(176, 1, tiles)).toBe(216)
    expect(nextTileEdge(-30, 1, tiles)).toBe(0)
    expect(nextTileEdge(216, -1, tiles)).toBe(176)
    expect(nextTileEdge(392, 1, tiles)).toBeUndefined()
  })

  it('puts a foot a few px off a tile back on it, but never across a gap', () => {
    expect(nearestTile(180, tiles, 16)).toEqual({ shift: -6, span: [0, 176] })
    expect(nearestTile(196, tiles, 16)).toBeNull()
  })
})
