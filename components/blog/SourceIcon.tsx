import Image from 'next/image'
import type { IconType } from 'react-icons'
import { SiAnthropic, SiClaude, SiGithub, SiRust, SiSlint, SiTauri, SiX, SiYoutube } from 'react-icons/si'
import { SOURCE_COLORS, type SourceId } from '@/lib/source-icons'

const ICONS: Record<Exclude<SourceId, 'n8'>, IconType> = {
  github: SiGithub,
  x: SiX,
  anthropic: SiAnthropic,
  claude: SiClaude,
  youtube: SiYoutube,
  tauri: SiTauri,
  slint: SiSlint,
  rust: SiRust,
}

// Sized in em so it follows the text (a list item, a sentence, a heading), and
// lowered a hair so its bottom sits on the baseline like a letter does.
const BOX = 'mr-[0.4em] inline-block h-[0.95em] w-[0.95em] shrink-0 align-[-0.12em]'

/** A small brand mark before a link's text. Decorative: the link's own words name it. */
export default function SourceIcon({ source }: { source: SourceId }) {
  if (source === 'n8') {
    return (
      <Image
        src="/brand/n8-mark.png"
        alt=""
        aria-hidden="true"
        width={1086}
        height={826}
        sizes="24px"
        className="mr-[0.4em] inline-block h-[0.95em] w-auto align-[-0.12em]"
      />
    )
  }
  const Icon = ICONS[source]
  return <Icon aria-hidden="true" focusable="false" className={BOX} style={{ color: SOURCE_COLORS[source] }} />
}
