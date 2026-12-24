/** Slower than this (about 40 frames a second) and the page is not keeping up. */
const SLOW_FRAME_MS = 25
const FRAMES = 30

/** The middle gap between frames, so one hitch does not count. */
export function middleGap(times: readonly number[]): number {
  const gaps = times.slice(1).map((time, i) => time - times[i])
  gaps.sort((a, b) => a - b)
  return gaps[Math.floor(gaps.length / 2)] ?? Infinity
}

/**
 * Whether the page draws its frames in time right now, from the next 30 (half
 * a second on a screen that keeps up). For decoration that should give way on
 * a computer without a graphics card, or a phone saving its battery. Aborting
 * answers false.
 */
export function keepsUp(signal: AbortSignal): Promise<boolean> {
  return new Promise((resolve) => {
    const times: number[] = []
    const frame = (time: number) => {
      if (signal.aborted) return resolve(false)
      times.push(time)
      if (times.length <= FRAMES) requestAnimationFrame(frame)
      else resolve(middleGap(times) < SLOW_FRAME_MS)
    }
    requestAnimationFrame(frame)
  })
}
