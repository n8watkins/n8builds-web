/**
 * The look of Scribe's preview page (owner, 2026-12-16: "like Cantrip,
 * aesthetic-wise"): warm paper, near-black ink, one cobalt accent, an
 * editorial serif for headings over the site's sans, hairlines instead of
 * boxes, and pill buttons. The colors and type are this page's own; nothing
 * is taken from Cantrip's brand.
 */
export const PAPER = {
  /** The page. */
  bg: 'bg-[#EEEAE0]',
  /** A second band, a shade lighter, to set one section apart. */
  band: 'bg-[#F6F3EC]',
  ink: 'text-[#18191D]',
  /** Body copy. */
  body: 'text-[#46443E]',
  /** Small print and labels. */
  quiet: 'text-[#6B675E]',
  accent: 'text-[#2747C9]',
  line: 'border-[#18191D]/12',
} as const

/** A heading in the serif, with room for one italic phrase in the accent (`<Accent>`). */
export const serifHeading = 'font-[family-name:var(--font-scribe-serif)] font-normal tracking-[-0.02em] text-[#18191D]'

export const primaryButton =
  'inline-flex items-center gap-2 rounded-full bg-[#18191D] px-5 py-2.5 text-[0.95rem] font-semibold text-[#F6F3EC] transition-colors hover:bg-[#2747C9] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2747C9]'

export const secondaryButton =
  'inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-[0.95rem] font-semibold text-[#18191D] ring-1 ring-[#18191D]/15 ring-inset transition-colors hover:bg-[#18191D]/[0.04] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2747C9]'
