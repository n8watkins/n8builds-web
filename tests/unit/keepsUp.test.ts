import { afterEach, describe, expect, it, vi } from 'vitest'
import { keepsUp, middleGap } from '@/lib/keepsUp'

/** A screen that draws a frame every `gap(n)` milliseconds. */
function screen(gap: (n: number) => number) {
  let time = 0
  let n = 0
  vi.stubGlobal('requestAnimationFrame', (draw: (time: number) => void) => {
    time += gap(n++)
    queueMicrotask(() => draw(time))
    return n
  })
}

const live = () => new AbortController().signal

afterEach(() => vi.unstubAllGlobals())

describe('keepsUp', () => {
  it('is true at 60 frames a second, one long hitch included', async () => {
    screen((n) => (n === 5 ? 400 : 16.7))
    expect(await keepsUp(live())).toBe(true)
  })

  it('is false at 20 or 30 frames a second', async () => {
    screen(() => 50)
    expect(await keepsUp(live())).toBe(false)
    screen(() => 33.3)
    expect(await keepsUp(live())).toBe(false)
  })

  it('is false once aborted', async () => {
    screen(() => 16.7)
    expect(await keepsUp(AbortSignal.abort())).toBe(false)
  })
})

it('middleGap is the middle one, and endless with nothing to measure', () => {
  expect(middleGap([0, 10, 30, 130])).toBe(20)
  expect(middleGap([5])).toBe(Infinity)
})
