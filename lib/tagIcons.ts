/**
 * The mark a build's tag pill shows beside its text (components/ui/TagPill.tsx).
 * One line per tag: a tag with no entry stays text-only (concepts like "MV3",
 * and names with no official mark on the site, like Kokoro: its Hugging Face
 * page and repo ship no logo file).
 *
 * - `stack`: a brand mark already on the site as a file in public/stack-icons/
 *   (the name is the AI kit tile's, see lib/stackIcons.ts).
 * - `mark`: a react-icons brand mark the kit has no tile for, in its brand colour
 *   (set in components/ui/TagPill.tsx).
 */
export type TagIcon = { stack: string } | { mark: 'chrome' | 'youtube' | 'stripe' }

export const TAG_ICONS: Record<string, TagIcon> = {
  Chrome: { mark: 'chrome' },
  'yt-dlp': { mark: 'youtube' },
  Stripe: { mark: 'stripe' },
  React: { stack: 'React' },
  TypeScript: { stack: 'TypeScript' },
  Gemini: { stack: 'Gemini' },
  Piper: { stack: 'Piper' },
  'Next.js': { stack: 'Next.js' },
  Firebase: { stack: 'Firebase' },
  // D1 is Cloudflare's database: the same mark as Workers.
  'Cloudflare Workers': { stack: 'Cloudflare' },
  D1: { stack: 'Cloudflare' },
}
