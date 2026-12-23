import { describe, expect, it, vi } from 'vitest'
import { fetchVideoBlob } from '@/lib/tweet-video'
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
