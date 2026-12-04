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
 * With `autoplay` the video is muted (browsers only allow muted autoplay), inline on
 * phones, and loops (YouTube loops a single video only when `playlist` is its own id).
 * It does not carry `autoplay=1`: the page starts and pauses it through YouTube's
 * postMessage API (`enablejsapi=1`) while it is in view (components/blog/youtube-embed.tsx),
 * so it never starts before the reader sees it.
 */
export function youTubeEmbedUrl(
  id: string,
  { autoplay = false, start }: { autoplay?: boolean; start?: number | null } = {},
) {
  const params: string[] = []
  if (autoplay) params.push('mute=1', 'loop=1', `playlist=${id}`, 'playsinline=1', 'enablejsapi=1')
  if (typeof start === 'number' && Number.isInteger(start) && start > 0) params.push(`start=${start}`)
  return `https://www.youtube-nocookie.com/embed/${id}` + (params.length ? `?${params.join('&')}` : '')
}

const START_MAX = 86400 * 7
const CLOCK = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/i

/**
 * The start time in seconds from a YouTube URL (`t=500`, `t=500s`, `t=8m20s`, `t=1h2m3s`,
 * `start=500`, in the query or a `#t=` fragment), or null when there is none or it is
 * invalid or zero.
 */
export function parseYouTubeStart(input: unknown): number | null {
  if (typeof input !== 'string') return null
  let url: URL
  try {
    url = new URL(input.trim())
  } catch {
    return null
  }
  const hash = new URLSearchParams(url.hash.replace(/^#/, ''))
  const raw = url.searchParams.get('t') ?? url.searchParams.get('start') ?? hash.get('t') ?? hash.get('start')
  if (!raw) return null
  const value = raw.trim()
  let seconds: number
  if (/^\d+$/.test(value)) {
    seconds = Number(value)
  } else {
    const m = CLOCK.exec(value)
    if (!m || !(m[1] || m[2] || m[3])) return null
    seconds = Number(m[1] ?? 0) * 3600 + Number(m[2] ?? 0) * 60 + Number(m[3] ?? 0)
  }
  return Number.isSafeInteger(seconds) && seconds > 0 && seconds <= START_MAX ? seconds : null
}

/** The postMessage command YouTube's embedded player understands, without its script tag. */
export const youTubeCommand = (func: 'playVideo' | 'pauseVideo') => JSON.stringify({ event: 'command', func, args: [] })

/** The handshake that makes the player post its state back (`infoDelivery`) to the page. */
export const YOUTUBE_LISTENING = JSON.stringify({ event: 'listening', id: 1, channel: 'widget' })

/** The player state in a message from the embed (1 playing, 2 paused), or null for any other message. */
export function youTubePlayerState(data: unknown): number | null {
  let msg: unknown = data
  if (typeof data === 'string') {
    try {
      msg = JSON.parse(data)
    } catch {
      return null
    }
  }
  if (!msg || typeof msg !== 'object') return null
  const m = msg as { event?: unknown; info?: unknown }
  if (m.event === 'onStateChange' && typeof m.info === 'number') return m.info
  if (m.event === 'infoDelivery' && m.info && typeof m.info === 'object') {
    const state = (m.info as { playerState?: unknown }).playerState
    return typeof state === 'number' ? state : null
  }
  return null
}

/** The public watch address for a video id. */
export const youTubeWatchUrl = (id: string) => `https://www.youtube.com/watch?v=${id}`
