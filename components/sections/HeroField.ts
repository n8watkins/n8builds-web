import type { CSSProperties } from 'react'

/**
 * The home page hero's grid field (owner, 2026-12-13: "a gradient fade out
 * that's clear on all sides", and the lights "not going far left than what I
 * want the gradient to be"). One ellipse drives both the grid's fade (the
 * mask in HeroV2.module.css, from the CSS variables in `heroFieldStyle`) and
 * where its lights may run (CardLights' `field`), so a light never shows past
 * the grid it runs on.
 *
 * All values are fractions of the hero's box: the ellipse is centered at
 * (cx, cy) with radii rx (at least rxMin px) and ry. At a normalized distance r from the center
 * the grid is fully shown up to `solid`, then eases out to nothing at 1.
 * The lights stay within `lights`, where the grid is still clearly visible.
 */
export const HERO_FIELD = {
  cx: 0.5,
  cy: 0.46,
  rx: 0.5,
  /**
   * On a phone half the hero is too narrow for the lights to find open line beside the copy: at least this many px.
   * Twice it is the 500px breakpoint in HeroV2.module.css; change both together.
   */
  rxMin: 250,
  ry: 0.56,
  solid: 0.34,
  lights: 0.66,
} as const

/** The CSS variables the hero's mask reads (the grid eases out from `solid` to the ellipse's edge). */
export const heroFieldStyle: CSSProperties = {
  ['--field-cx' as string]: `${HERO_FIELD.cx * 100}%`,
  ['--field-cy' as string]: `${HERO_FIELD.cy * 100}%`,
  ['--field-rx' as string]: `${HERO_FIELD.rx * 100}%`,
  ['--field-rx-min' as string]: `${HERO_FIELD.rxMin}px`,
  ['--field-ry' as string]: `${HERO_FIELD.ry * 100}%`,
  ['--field-solid' as string]: `${HERO_FIELD.solid * 100}%`,
  // Not read by the CSS: says where the lights stop, for the hero's tests.
  ['--field-lights' as string]: `${HERO_FIELD.lights * 100}%`,
}
