import { whoami } from '@/data/loadout'

/** Seconds per typed character, and the pause between lines. */
const CHAR = 0.032
const PAUSE = 0.3
/** Typing starts once the terminal has mostly faded in. */
const FIRST = 0.55

/**
 * When each line starts typing and how long its cursor stays on it (it waits
 * there through the pause), and when the prompt comes back.
 */
const typing = (() => {
  const starts: number[] = []
  const holds: number[] = []
  let t = FIRST
  whoami.forEach((line, i) => {
    starts.push(+t.toFixed(3))
    t += line.length * CHAR + PAUSE
    // The last line's cursor goes as the prompt's appears, so there is one cursor.
    holds.push(+(line.length * CHAR + (i < whoami.length - 1 ? PAUSE : 0)).toFixed(3))
  })
  return { starts, holds, end: +(t - PAUSE).toFixed(3) }
})()

/** The same timing, for the hero's whoami lines (components/sections/HeroV2.tsx). */
export { typing as whoamiTyping }
