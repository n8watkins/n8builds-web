import Image from 'next/image'
import { SiGooglechrome, SiStripe, SiYoutube } from 'react-icons/si'
import type { IconType } from 'react-icons'
import { stackIconSrc } from '@/lib/stackIcons'
import { TAG_ICONS } from '@/lib/tagIcons'

/** react-icons marks the stack tiles do not cover, each in its brand colour (legible on the dark pill). */
const MARKS: Record<'chrome' | 'youtube' | 'stripe', { Icon: IconType; color: string }> = {
  chrome: { Icon: SiGooglechrome, color: '#4285F4' },
  youtube: { Icon: SiYoutube, color: '#FF0000' },
  stripe: { Icon: SiStripe, color: '#7A73FF' },
}

/**
 * A build's tag as a pill. Where the tag names a thing with a mark (lib/tagIcons.ts)
 * the mark sits left of the text in a fixed 14px box (no shift when its file
 * loads; the pill is no taller than a text-only one). The icon is decorative:
 * the pill's text is its accessible name.
 */
export default function TagPill({ tag }: { tag: string }) {
  const icon = TAG_ICONS[tag]
  const mark = icon && 'mark' in icon ? MARKS[icon.mark] : undefined
  return (
    <span
      data-tag-pill
      className="inline-flex items-center gap-1 rounded-md border border-white/8 bg-white/3 px-2 py-0.5 font-mono text-[0.68rem] text-slate-400"
    >
      {mark ? (
        <mark.Icon aria-hidden="true" data-tag-icon className="h-3.5 w-3.5 shrink-0" style={{ color: mark.color }} />
      ) : icon && 'stack' in icon ? (
        <Image
          src={stackIconSrc(icon.stack)}
          alt=""
          aria-hidden="true"
          width={14}
          height={14}
          unoptimized
          data-tag-icon
          className="h-3.5 w-3.5 shrink-0"
        />
      ) : null}
      {tag}
    </span>
  )
}
