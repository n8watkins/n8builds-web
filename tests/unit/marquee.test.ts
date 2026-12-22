import { describe, expect, it } from 'vitest'
import { shiftIntoView } from '@/components/magicui/marquee'

/** How far a held row slides to show the item the keyboard is on (components/magicui/marquee.tsx). */
describe('shiftIntoView', () => {
  const row = { left: 0, right: 1000 }

  it('leaves an item clear of the faded edges where it is', () => {
    expect(shiftIntoView({ left: 400, right: 500 }, row)).toBe(0)
  })

  it('brings an item in from either side, just clear of the fade', () => {
    expect(shiftIntoView({ left: -4800, right: -4700 }, row)).toBe(5050)
    expect(shiftIntoView({ left: 1600, right: 1700 }, row)).toBe(-950)
  })

  it('centers an item in a row too narrow for it to clear both edges', () => {
    const by = shiftIntoView({ left: 900, right: 1200 }, { left: 20, right: 370 })
    expect((900 + 1200) / 2 + by).toBe((20 + 370) / 2)
  })
})
