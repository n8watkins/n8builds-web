/**
 * The look of Scribe's preview page. First warm paper (owner, 2026-12-16:
 * "like Cantrip, aesthetic-wise"), now dark (owner, 2026-12-20: "the redesign
 * is improved but its light themed"), in the spirit of Cantrip's dark mode: a
 * cool near-black page under the site's dark bar, warm off-white ink, one
 * periwinkle accent, an editorial serif for headings over the site's sans,
 * hairlines instead of boxes, and light pill buttons. The colors and type are
 * this page's own; nothing is taken from Cantrip's brand.
 *
 * One page color throughout (owner, 2026-12-20: no other background around
 * the live demo; the window stands apart by its own shadow).
 *
 * Contrast (WCAG 2.x) on the page: ink 15.9, body 9.9, quiet 6.8, accent 8.1;
 * all AA, and AAA except quiet. Every class is written out in full so
 * Tailwind finds it.
 */
export const THEME = {
  /** The page, a shade lighter than the site's bar (#050812), so the bar sits on it as a band of its own. */
  bg: 'bg-[#0A0D14]',
  ink: 'text-scribe-paper',
  /** Body copy. */
  body: 'text-[#BDB9AF]',
  /** Small print and labels. */
  quiet: 'text-scribe-quiet',
  accent: 'text-scribe-accent',
  line: 'border-scribe-paper/12',
} as const

/** A heading in the serif, with room for one italic phrase in the accent (`<em className={THEME.accent}>`). */
export const serifHeading = 'font-[family-name:var(--font-scribe-serif)] font-normal tracking-[-0.02em] text-scribe-paper'

/** The focus ring every control on the page shares. */
export const focusRing = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-scribe-accent'

export const primaryButton = `inline-flex items-center gap-2 rounded-full bg-scribe-paper px-5 py-2.5 text-[0.95rem] font-semibold text-[#0A0D14] transition-colors hover:bg-scribe-accent ${focusRing}`

export const secondaryButton = `inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-[0.95rem] font-semibold text-scribe-paper ring-1 ring-scribe-paper/20 ring-inset transition-colors hover:bg-scribe-paper/[0.06] ${focusRing}`
