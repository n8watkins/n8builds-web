/**
 * The mark a build's tag pill shows beside its text (components/ui/TagPill.tsx).
 * One line per tag: a tag with no entry stays text-only (concepts like
 * "Local AI" or "MV3", and names with no mark on the site yet, like Kokoro).
 *
 * - `stack`: a brand mark already on the site as a file in public/stack-icons/
 *   (the name is the AI kit tile's, see lib/stackIcons.ts).
 * - `chrome`: the Chrome logo from react-icons (the kit has no Chrome tile).
 */
export type TagIcon = { stack: string } | 'chrome'

export const TAG_ICONS: Record<string, TagIcon> = {
  Chrome: 'chrome',
  React: { stack: 'React' },
  TypeScript: { stack: 'TypeScript' },
  Gemini: { stack: 'Gemini' },
  Piper: { stack: 'Piper' },
}
