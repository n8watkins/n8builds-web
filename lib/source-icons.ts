// Which brand icon a link in a post gets, by where it points. Pure data and
// matching, so it can be unit tested; components/blog/SourceIcon.tsx draws it.

export type SourceId = 'github' | 'x' | 'anthropic' | 'claude' | 'n8' | 'youtube' | 'tauri' | 'slint' | 'rust'

/** Hosts (and their subdomains) per source. */
const HOSTS: Record<SourceId, string[]> = {
  github: ['github.com', 'github.blog'],
  x: ['x.com', 'twitter.com'],
  anthropic: ['anthropic.com'],
  claude: ['claude.com', 'claude.ai', 'claude.dev'],
  n8: ['n8builds.dev'],
  youtube: ['youtube.com', 'youtu.be'],
  tauri: ['tauri.app'],
  slint: ['slint.dev'],
  rust: ['rust-lang.org'],
}

/**
 * Icon colors. Brand color where it reads on the dark page (3:1 or better
 * against #050812, checked by the unit test); white where the brand is black.
 */
export const SOURCE_COLORS: Record<SourceId, string> = {
  github: '#f1f5f9',
  x: '#f1f5f9',
  anthropic: '#d4a27f',
  claude: '#d97757',
  n8: '#f1f5f9', // unused: the n8 mark is a picture
  youtube: '#ff4343',
  tauri: '#24c8d8',
  slint: '#3d8bff',
  rust: '#f1f5f9',
}

const bySuffix = (host: string, domain: string) => host === domain || host.endsWith(`.${domain}`)

/** The source of a link, or null for any other site (and for anchors, mail and phone links). */
export function sourceForHref(href: string | undefined | null): SourceId | null {
  if (!href) return null
  // A link to a page on this site (but not "//other.example").
  if (href.startsWith('/') && !href.startsWith('//')) return 'n8'
  let host: string
  try {
    const url = new URL(href)
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null
    host = url.hostname.toLowerCase()
  } catch {
    return null
  }
  for (const id of Object.keys(HOSTS) as SourceId[]) {
    if (HOSTS[id].some((d) => bySuffix(host, d))) return id
  }
  return null
}
