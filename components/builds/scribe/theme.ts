/**
 * The look of Scribe's preview page. First warm paper (owner, 2026-12-16:
 * "like Cantrip, aesthetic-wise"), now dark (owner, 2026-12-20: "the redesign
 * is improved but its light themed"), in the spirit of Cantrip's dark mode: a
 * cool near-black page under the site's dark bar, warm off-white ink, one
 * periwinkle accent, an editorial serif for headings over the site's sans,
 * hairlines instead of boxes, and light pill buttons. The colors and type are
 * this page's own; nothing is taken from Cantrip's brand.
 *
 * Contrast (WCAG 2.x), on the page / the band: ink 15.9 / 15.1, body 9.9 / 9.4,
 * quiet 6.8 / 6.4, accent 8.1 / 7.7; all AA, and AAA except quiet.
 * Every class is written out in full so Tailwind finds it.
 */
export const THEME = {
  /** The page, a shade lighter than the site's bar (#050812), so the bar sits on it as a band of its own. */
  bg: 'bg-[#0A0D14]',
  /** A second band, a shade lighter again, to set the live window's section apart. */
  band: 'bg-[#10141C]',
  ink: 'text-[#ECE8DE]',
  /** Body copy. */
  body: 'text-[#BDB9AF]',
  /** Small print and labels. */
  quiet: 'text-[#9C988E]',
  accent: 'text-[#8EA2FF]',
  line: 'border-[#ECE8DE]/12',
} as const

/** A heading in the serif, with room for one italic phrase in the accent (`<em className={THEME.accent}>`). */
export const serifHeading = 'font-[family-name:var(--font-scribe-serif)] font-normal tracking-[-0.02em] text-[#ECE8DE]'

/** The focus ring every control on the page shares. */
export const focusRing = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8EA2FF]'

export const primaryButton = `inline-flex items-center gap-2 rounded-full bg-[#ECE8DE] px-5 py-2.5 text-[0.95rem] font-semibold text-[#0A0D14] transition-colors hover:bg-[#8EA2FF] ${focusRing}`

export const secondaryButton = `inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-[0.95rem] font-semibold text-[#ECE8DE] ring-1 ring-[#ECE8DE]/20 ring-inset transition-colors hover:bg-[#ECE8DE]/[0.06] ${focusRing}`
