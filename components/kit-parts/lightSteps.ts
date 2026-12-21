/**
 * Where the light is while something is sent (Sending.tsx), apart from the drawing so it can be
 * tested without a browser. It goes prompt, wire, build, wire, ship, then back along the wire
 * under them, and round again for as long as the answer takes. No spot stands for a share of
 * the work: how long the wait is, nobody knows.
 */
export const STEPS = ['prompt', 'build', 'ship'] as const
/** 0 prompt, 1 wire, 2 build, 3 wire, 4 ship, 5 the wire back. */
export const SHIP = 4
export const BACK = 5
const SPOTS = 6

export type Answer = 'waiting' | 'sent' | 'failed'

/** How long the light spends on a spot, in ms: slower on a step than on a wire, and quicker once the answer is in. */
export function dwell(spot: number, answer: Answer): number {
  const onStep = spot % 2 === 0
  if (answer === 'waiting') return spot === BACK ? 550 : onStep ? 600 : 220
  return onStep ? 200 : 120
}

/** The next spot. Once the answer is in, the light runs on to ship and settles there, sent or not. */
export function advance(spot: number, answer: Answer): { spot: number; settled: boolean } {
  if (answer === 'waiting') return { spot: (spot + 1) % SPOTS, settled: false }
  // On the way back it has only just left ship, so it need not go round again.
  if (spot >= SHIP) return { spot: SHIP, settled: true }
  return { spot: spot + 1, settled: false }
}

/** The longest the light takes to settle once the answer is in. */
export const SETTLE_MS = [0, 1, 2, 3, 4].reduce((sum, spot) => sum + dwell(spot, 'sent'), 0)
