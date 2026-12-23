/**
 * The hover effect for the Loadout's tech stack items and the dev setup chips
 * (owner, 2026-12-13: "there should be some hover effects for hovering over my
 * tech stack"; "make it clearly visible at a glance"): the whole item lifts
 * 3px, a tint and a glow in its accent color (`--accent`, cyan where it has
 * none) fade in around it, and its border takes the accent.
 *
 * Only transform, opacity, color and box-shadow change, and nothing around the
 * item moves: the tint and glow are a pseudo-element faded in with opacity.
 * Tailwind 4 applies `hover:` only where the device can hover, so touch screens
 * get nothing (and nothing is hidden by it). Under reduced motion the lift is
 * dropped and the rest just appears.
 *
 * `hoverLift` is for items that are not interactive (hover only: they are not
 * tab stops, so no focus styling). `hoverLiftFocusable` is for things that
 * already take focus (the picker's chips) and reacts to keyboard focus too.
 * Both go on the element that lifts; add `group/lift` to it, and use
 * `group-hover/lift:` on its parts (the tile's border, the name's color).
 */
// Class names are written out in full: Tailwind finds them by scanning the text.
const common = [
  'relative transition-transform duration-200 ease-out motion-reduce:transition-none',
  'after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:opacity-0',
  'after:bg-[color-mix(in_srgb,var(--accent,var(--color-wire))_20%,transparent)]',
  'after:shadow-[0_0_0_1px_color-mix(in_srgb,var(--accent,var(--color-wire))_80%,transparent),0_12px_28px_-6px_var(--accent,var(--color-wire))]',
  'after:transition-opacity after:duration-200 motion-reduce:after:transition-none',
  // An unseen strip over the 3px it leaves below (4px: it starts inside the border). Without it, a
  // pointer resting on the lower edge lost the item as it rose, and it bobbed up and down.
  'hover:before:absolute hover:before:inset-x-0 hover:before:top-full hover:before:h-1',
]

export const hoverLift = [
  ...common,
  'hover:-translate-y-[3px] motion-reduce:hover:translate-y-0 hover:after:opacity-100',
].join(' ')

export const hoverLiftFocusable = [
  ...common,
  'outline-none hover:-translate-y-[3px] focus-visible:-translate-y-[3px]',
  'motion-reduce:hover:translate-y-0 motion-reduce:focus-visible:translate-y-0',
  'hover:after:opacity-100 focus-visible:after:opacity-100',
  'focus-visible:ring-2 focus-visible:ring-[var(--accent,var(--color-wire))]',
].join(' ')

/** Parts of a `group/lift` item that react with it: the icon tile's border, the name's color. */
export const hoverLiftTile = 'transition-colors duration-200 group-hover/lift:border-[var(--accent,var(--color-wire))]'
export const hoverLiftName = 'transition-colors duration-200 group-hover/lift:text-[var(--accent,var(--color-wire))]'
