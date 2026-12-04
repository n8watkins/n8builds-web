import { describe, expect, it, vi } from 'vitest'
import { autoplayVideoSrc, fetchVideoBlob, MAX_VIDEO_BITRATE, pickVideoVariant } from '@/lib/tweet-video'
import { buildContentSecurityPolicy } from '@/lib/security/headers.mjs'

describe('fetchVideoBlob', () => {
  it('asks without a Referer or cookies (X refuses a video request with another site as Referer)', async () => {
    const blob = new Blob(['x'])
    const fetchImpl = vi.fn().mockResolvedValue({ ok: true, status: 206, blob: async () => blob })
    await expect(fetchVideoBlob('https://video.twimg.com/a.mp4', undefined, fetchImpl)).resolves.toBe(blob)
    expect(fetchImpl).toHaveBeenCalledWith('https://video.twimg.com/a.mp4', expect.objectContaining({ referrerPolicy: 'no-referrer', credentials: 'omit', mode: 'cors' }))
  })

  it('throws on a refused answer (403) so the card falls back to the poster', async () => {
    const fetchImpl = vi.fn().mockResolvedValue({ ok: false, status: 403, blob: async () => new Blob() })
    await expect(fetchVideoBlob('https://video.twimg.com/a.mp4', undefined, fetchImpl)).rejects.toThrow('403')
  })
})

describe('CSP for the autoplaying card video', () => {
  it('lets the page fetch from video.twimg.com and play a blob, and nothing wider', () => {
    const csp = buildContentSecurityPolicy()
    expect(csp).toMatch(/connect-src [^;]*https:\/\/video\.twimg\.com/)
    expect(csp).toMatch(/media-src 'self' blob: https:\/\/video\.twimg\.com(;|$)/)
  })
})

const v = (bitrate: number | undefined, name: string, content_type = 'video/mp4') => ({
  content_type,
  url: `https://video.twimg.com/${name}`,
  ...(bitrate === undefined ? {} : { bitrate }),
})
const video = (variants: unknown[]) => ({ type: 'video', video_info: { variants } })
const HLS = v(undefined, 'p.m3u8', 'application/x-mpegURL')

describe('pickVideoVariant', () => {
  it('takes the highest MP4 bitrate at or under 2 Mbps, ignoring the HLS playlist', () => {
    const media = video([HLS, v(256000, 'low.mp4'), v(2176000, 'high.mp4'), v(832000, 'mid.mp4')])
    expect(pickVideoVariant(media)).toBe('https://video.twimg.com/mid.mp4')
  })
  it('accepts a bitrate exactly at the limit', () => {
    expect(pickVideoVariant(video([v(MAX_VIDEO_BITRATE, 'edge.mp4'), v(500, 'low.mp4')]))).toBe('https://video.twimg.com/edge.mp4')
  })
  it('falls back to the lightest MP4 when all are heavier than the limit', () => {
    expect(pickVideoVariant(video([v(5000000, 'a.mp4'), v(3000000, 'b.mp4')]))).toBe('https://video.twimg.com/b.mp4')
  })
  it('uses the first MP4 when no bitrate is stated (a GIF)', () => {
    expect(pickVideoVariant({ type: 'animated_gif', video_info: { variants: [v(0, 'g.mp4')] } })).toBe('https://video.twimg.com/g.mp4')
  })
  it('is null for a photo, no MP4, other hosts, or malformed data', () => {
    expect(pickVideoVariant({ type: 'photo' })).toBeNull()
    expect(pickVideoVariant(video([HLS]))).toBeNull()
    expect(pickVideoVariant(video([{ content_type: 'video/mp4', url: 'https://evil.example/a.mp4', bitrate: 1 }]))).toBeNull()
    expect(pickVideoVariant(video([{ content_type: 'video/mp4', url: 'http://video.twimg.com/a.mp4', bitrate: 1 }]))).toBeNull()
    expect(pickVideoVariant({ type: 'video', video_info: { variants: 'x' } })).toBeNull()
    expect(pickVideoVariant(null)).toBeNull()
  })
})

describe('autoplayVideoSrc (the render decision)', () => {
  const media = [video([v(832000, 'mid.mp4')])]
  it('plays a lone video when autoplay is on', () => {
    expect(autoplayVideoSrc({ autoplay: true, hideMedia: false, media })).toBe('https://video.twimg.com/mid.mp4')
  })
  it('stays a poster when autoplay is off, media is hidden, or there is no video', () => {
    expect(autoplayVideoSrc({ autoplay: false, hideMedia: false, media })).toBeNull()
    expect(autoplayVideoSrc({ autoplay: true, hideMedia: true, media })).toBeNull()
    expect(autoplayVideoSrc({ autoplay: true, hideMedia: false, media: [{ type: 'photo' }] })).toBeNull()
    expect(autoplayVideoSrc({ autoplay: true, hideMedia: false, media: [] })).toBeNull()
  })
  it('keeps posters in a multi-item grid', () => {
    expect(autoplayVideoSrc({ autoplay: true, hideMedia: false, media: [...media, ...media] })).toBeNull()
  })
})
