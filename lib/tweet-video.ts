/**
 * Picking the video file for an autoplaying X post card (components/blog/tweet-video.tsx).
 *
 * Pure, so the unit tests need no browser. The syndication payload lists several MP4
 * renditions (typically about 0.26, 0.83 and 2.18 Mbps for a video) plus an HLS playlist
 * that a plain <video> cannot play everywhere, so only MP4 is considered.
 */

/** The most a looping, muted card video should cost per second of playback. */
export const MAX_VIDEO_BITRATE = 2_000_000

type Variant = { content_type?: unknown; url?: unknown; bitrate?: unknown }
type VideoMedia = { type?: unknown; video_info?: { variants?: unknown } | null }

const isMp4 = (v: Variant): v is { content_type: string; url: string; bitrate?: unknown } =>
  v?.content_type === 'video/mp4' && typeof v.url === 'string' && /^https:\/\/video\.twimg\.com\//.test(v.url)

const rate = (v: Variant) => (typeof v.bitrate === 'number' && v.bitrate > 0 ? v.bitrate : 0)

/**
 * The MP4 address to play: the highest bitrate at or under MAX_VIDEO_BITRATE; if every
 * rendition is heavier, the lightest one; if no rendition states a bitrate (a GIF has
 * one), the first. Only https://video.twimg.com addresses are accepted (the CSP's media-src).
 * Null when there is nothing playable.
 */
export function pickVideoVariant(media: VideoMedia | null | undefined): string | null {
  if (!media || (media.type !== 'video' && media.type !== 'animated_gif')) return null
  const variants = media.video_info?.variants
  if (!Array.isArray(variants)) return null
  const mp4 = (variants as Variant[]).filter(isMp4)
  if (!mp4.length) return null
  const known = mp4.filter((v) => rate(v) > 0)
  if (!known.length) return mp4[0].url as string
  const fits = known.filter((v) => rate(v) <= MAX_VIDEO_BITRATE)
  const best = fits.length
    ? fits.reduce((a, b) => (rate(b) > rate(a) ? b : a))
    : known.reduce((a, b) => (rate(b) < rate(a) ? b : a))
  return best.url as string
}

/**
 * The video to autoplay in a card: only when the block asks for it, media is not hidden,
 * and the post's single media item is a video or GIF with a playable file. A grid of
 * several items keeps the plain posters. Null means "render the card as before".
 */
export function autoplayVideoSrc(opts: { autoplay: boolean; hideMedia: boolean; media: VideoMedia[] }): string | null {
  if (!opts.autoplay || opts.hideMedia || opts.media.length !== 1) return null
  return pickVideoVariant(opts.media[0])
}

/**
 * Download a video file without sending a Referer. X's video host answers 403 to a
 * request that carries another site's Referer, and a <video> element cannot leave it
 * out, so the card fetches the file itself (the host allows the cross-origin read) and
 * plays it from a blob. Throws on a failed or refused answer.
 */
export async function fetchVideoBlob(src: string, signal?: AbortSignal, fetchImpl: typeof fetch = fetch): Promise<Blob> {
  const res = await fetchImpl(src, { referrerPolicy: 'no-referrer', credentials: 'omit', mode: 'cors', signal })
  if (!res.ok) throw new Error(`video ${res.status}`)
  return res.blob()
}
