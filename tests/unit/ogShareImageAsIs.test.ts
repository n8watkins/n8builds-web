import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const getPostBySlug = vi.fn()
const shareCard = vi.fn()

vi.mock('@/lib/sanity', () => ({ getPostBySlug: (slug: string) => getPostBySlug(slug), getAllPosts: async () => [] }))
vi.mock('@/lib/og-card', () => ({ shareCard: (options: unknown) => shareCard(options) }))

import { GET } from '@/app/blog/[slug]/og.png/route'

const SEO_URL = 'https://cdn.sanity.io/images/p/d/chart-1200x630.png'
const COVER_URL = 'https://cdn.sanity.io/images/p/d/cover.jpg'
const GENERATED = new Response('generated', { headers: { 'content-type': 'image/png' } })

const post = (extra: Record<string, unknown> = {}) => ({
  title: '8x less memory',
  slug: { current: 'less-memory' },
  topics: ['performance'],
  coverUrl: COVER_URL,
  ...extra,
})

const call = () => GET(new Request('http://localhost/'), { params: Promise.resolve({ slug: 'less-memory' }) })

describe('a post share card (og.png)', () => {
  const fetchMock = vi.fn()

  beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock)
    shareCard.mockResolvedValue(GENERATED)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.clearAllMocks()
    fetchMock.mockReset()
  })

  it('shows the share image itself, cropped by the CDN, when the switch is on', async () => {
    getPostBySlug.mockResolvedValue(post({ seoOgUrl: SEO_URL, seoOgAsIs: true }))
    fetchMock.mockResolvedValue(new Response(new Uint8Array([1, 2, 3]), { status: 200 }))

    const response = await call()

    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(fetchMock).toHaveBeenCalledWith(`${SEO_URL}?w=1200&h=630&fit=crop&fm=jpg&q=90`)
    expect(shareCard).not.toHaveBeenCalled()
    expect(response.headers.get('content-type')).toBe('image/jpeg')
    expect(response.headers.get('cache-control')).toContain('max-age=31536000')
    expect(Array.from(new Uint8Array(await response.arrayBuffer()))).toEqual([1, 2, 3])
  })

  it('falls back to the generated card when the CDN request fails', async () => {
    getPostBySlug.mockResolvedValue(post({ seoOgUrl: SEO_URL, seoOgAsIs: true }))
    fetchMock.mockResolvedValue(new Response('nope', { status: 500 }))

    expect(await call()).toBe(GENERATED)
    expect(shareCard).toHaveBeenCalledTimes(1)
  })

  it('falls back to the generated card when the CDN request throws', async () => {
    getPostBySlug.mockResolvedValue(post({ seoOgUrl: SEO_URL, seoOgAsIs: true }))
    fetchMock.mockRejectedValue(new Error('network'))

    expect(await call()).toBe(GENERATED)
  })

  it('draws the title over the share image when the switch is off', async () => {
    getPostBySlug.mockResolvedValue(post({ seoOgUrl: SEO_URL, seoOgAsIs: false }))
    fetchMock.mockResolvedValue(new Response(new Uint8Array([9]), { status: 200 }))

    expect(await call()).toBe(GENERATED)
    expect(shareCard).toHaveBeenCalledWith(expect.objectContaining({ title: '8x less memory' }))
    expect(fetchMock).toHaveBeenCalledWith(`${SEO_URL}?w=1200&h=630&fit=crop&fm=jpg`)
  })

  it('never shows the cover as it is: with no share image the switch does nothing', async () => {
    getPostBySlug.mockResolvedValue(post({ seoOgAsIs: true }))
    fetchMock.mockResolvedValue(new Response(new Uint8Array([9]), { status: 200 }))

    expect(await call()).toBe(GENERATED)
    expect(fetchMock).toHaveBeenCalledWith(`${COVER_URL}?w=1200&h=630&fit=crop&fm=jpg`)
    expect(fetchMock).not.toHaveBeenCalledWith(expect.stringContaining('q=90'))
  })
})
