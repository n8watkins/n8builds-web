/**
 * YouTube URLs for blog posts (the `youtube` body block).
 *
 * Pure, so the unit tests need no browser. The Studio schema
 * (n8builds-studio, schemas/youtube.ts) accepts the same URL shapes.
 */

const ID = /^[\w-]{11}$/
const HOSTS = new Set(['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtube-nocookie.com', 'www.youtube-nocookie.com'])

/** The 11-character video id in a YouTube watch, youtu.be, embed or shorts URL, or null. */
export function parseYouTubeId(input: unknown): string | null {
  if (typeof input !== 'string') return null
  let url: URL
  try {
    url = new URL(input.trim())
  } catch {
    return null
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null
  const host = url.hostname.toLowerCase()
  let id: string | null = null
  if (host === 'youtu.be' || host === 'www.youtu.be') {
    id = url.pathname.split('/')[1] ?? null
  } else if (HOSTS.has(host)) {
    const [, first, second] = url.pathname.split('/')
    if (first === 'watch') id = url.searchParams.get('v')
    else if (first === 'embed' || first === 'shorts') id = second ?? null
  }
  return id && ID.test(id) ? id : null
}

/**
 * The privacy-enhanced embed address for a video id (allowed by the CSP's frame-src).
 * With `autoplay` it starts muted (browsers only allow muted autoplay), inline on
 * phones, and loops; YouTube loops a single video only when `playlist` is its own id.
 */
export const youTubeEmbedUrl = (id: string, { autoplay = false }: { autoplay?: boolean } = {}) =>
  `https://www.youtube-nocookie.com/embed/${id}` +
  (autoplay ? `?autoplay=1&mute=1&loop=1&playlist=${id}&playsinline=1` : '')

/** The public watch address for a video id. */
export const youTubeWatchUrl = (id: string) => `https://www.youtube.com/watch?v=${id}`
