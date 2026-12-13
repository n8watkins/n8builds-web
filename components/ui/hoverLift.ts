/**
 * The hover and keyboard-focus effect for the Loadout's tech stack items and
 * the dev setup tiles (owner, 2026-12-13: "there should be some hover effects
 * for hovering over my tech stack"): the item lifts 2px and a glow in its
 * accent colour (`--accent`, cyan where it has none) fades in under it.
 *
 * Only transform and opacity change, so nothing around the item moves. The
 * glow is a pseudo-element faded in with opacity. Tailwind 4 applies `hover:`
 * only where the device can hover, so touch screens get nothing (and nothing
 * is hidden by it). Under reduced motion the lift is dropped and the glow
 * just appears.
 *
 * Put on the element that lifts; it must be `relative`-safe (this adds it).
 */
export const hoverLift = [
  'relative outline-none transition-transform duration-200 ease-out',
  'hover:-translate-y-0.5 focus-visible:-translate-y-0.5',
  'motion-reduce:transition-none motion-reduce:hover:translate-y-0 motion-reduce:focus-visible:translate-y-0',
  'after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:opacity-0',
  'after:shadow-[0_8px_18px_-6px_var(--accent,#22d3ee)] after:transition-opacity after:duration-200 motion-reduce:after:transition-none',
  'hover:after:opacity-70 focus-visible:after:opacity-100',
  'focus-visible:ring-2 focus-visible:ring-(--accent,#22d3ee)',
].join(' ')

/**
 * The same effect on an icon tile inside an item: put `hoverLiftGroup` on the
 * item (it takes the focus and the pointer) and `hoverLiftIcon` on the tile.
 */
export const hoverLiftGroup = 'group/lift rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-(--accent,#22d3ee) focus-visible:ring-offset-2 focus-visible:ring-offset-[#050d1c]'
export const hoverLiftIcon = [
  'relative transition-transform duration-200 ease-out',
  'group-hover/lift:-translate-y-0.5 group-focus-visible/lift:-translate-y-0.5',
  'motion-reduce:transition-none motion-reduce:group-hover/lift:translate-y-0 motion-reduce:group-focus-visible/lift:translate-y-0',
  'after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:opacity-0',
  'after:shadow-[0_8px_16px_-4px_var(--accent,#22d3ee)] after:transition-opacity after:duration-200 motion-reduce:after:transition-none',
  'group-hover/lift:after:opacity-80 group-focus-visible/lift:after:opacity-100',
].join(' ')
