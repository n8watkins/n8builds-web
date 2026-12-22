import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const getTweet = vi.hoisted(() => vi.fn())
vi.mock('react-tweet/api', () => ({ getTweet }))

import { PortableTextRenderer } from '@/components/blog/portable-text'
import { TweetCard } from '@/components/blog/tweet-card'
import { TweetVideoView } from '@/components/blog/tweet-video'

const ID = '2125508105262043195'
const URL_ = `https://x.com/levelsio/status/${ID}`
const html = async (props: { caption?: string; hideMedia?: boolean; autoplay?: boolean; hideQuote?: boolean } = {}) =>
  renderToStaticMarkup(await TweetCard({ id: ID, url: URL_, caption: props.caption ?? '', hideMedia: props.hideMedia, autoplay: props.autoplay, hideQuote: props.hideQuote }))

const user = (name: string, screen_name: string, extra = {}) => ({
  id_str: '1',
  name,
  screen_name,
  profile_image_url_https: `https://pbs.twimg.com/profile_images/1/${screen_name}_normal.jpg`,
  profile_image_shape: 'Circle',
  verified: false,
  is_blue_verified: true,
  ...extra,
})
const video = {
  type: 'video',
  media_url_https: 'https://pbs.twimg.com/amplify_video_thumb/1/img/poster.jpg',
  original_info: { width: 1920, height: 1080 },
  video_info: { duration_millis: 22000, variants: [{ content_type: 'video/mp4', url: 'https://video.twimg.com/a.mp4' }] },
}
const photo = {
  type: 'photo',
  media_url_https: 'https://pbs.twimg.com/media/photo.jpg',
  original_info: { width: 1200, height: 800 },
  ext_alt_text: 'A chart',
}
const quote = {
  id_str: '2125315491522650299',
  text: 'You can now install Claude artifacts as desktop apps. https://t.co/media',
  display_text_range: [0, 54],
  created_at: '2026-11-24T19:47:54.000Z',
  user: user('ClaudeDevs', 'ClaudeDevs', { highlighted_label: { badge: { url: 'https://pbs.twimg.com/profile_images/9/a_bigger.jpg' } } }),
  entities: { media: [{ indices: [55, 72] }] },
  mediaDetails: [video],
  reply_count: 1532,
  retweet_count: 4986,
  favorite_count: 72617,
}
const post = (extra = {}) => ({
  text: 'I told you they will eat everything',
  display_text_range: [0, 35],
  created_at: '2026-11-25T08:33:16.000Z',
  user: user('Levels', 'levelsio'),
  entities: {},
  conversation_count: 212,
  favorite_count: 4421,
  quoted_tweet: quote,
  ...extra,
})

beforeEach(() => {
  getTweet.mockReset()
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

describe('TweetCard', () => {
  it('shows the card with a caption under it', async () => {
    getTweet.mockResolvedValue(post())
    const out = await html({ caption: 'Levels on the launch' })
    // A User-Agent is required: the endpoint answers 400 without one, as a Worker's fetch sends none.
    expect(getTweet).toHaveBeenCalledWith(
      ID,
      expect.objectContaining({ signal: expect.anything(), headers: { 'User-Agent': expect.stringContaining('n8builds') } }),
    )
    expect(out).toContain('I told you they will eat everything')
    expect(out).toContain('Levels')
    expect(out).toContain('@levelsio')
    expect(out).toContain('Nov 25, 2026')
    expect(out).not.toMatch(/\d:\d\d (AM|PM)/)
    expect(out).toContain('<figcaption')
    expect(out).toContain('Levels on the launch')
    // The whole card links to the post in a new tab, with the screen reader hint.
    expect(out).toContain(`href="${URL_}" target="_blank" rel="noopener noreferrer"`)
    expect(out).toContain('(opens in a new tab)')
    expect(out).not.toMatch(/Follow|Copy link|Read \d+ repl/)
  })

  it('has no caption element when none is given', async () => {
    getTweet.mockResolvedValue(post({ quoted_tweet: undefined }))
    expect(await html()).not.toContain('figcaption')
  })

  it('shows the quoted post with its text, short date and the video poster with a duration pill', async () => {
    getTweet.mockResolvedValue(post())
    const out = await html()
    expect(out).toContain('ClaudeDevs')
    expect(out).toContain('@ClaudeDevs')
    expect(out).toContain('Nov 24')
    expect(out).toContain('You can now install Claude artifacts as desktop apps.')
    // The trailing media link is cut by the display range.
    expect(out).not.toContain('t.co')
    expect(out).toContain('src="https://pbs.twimg.com/amplify_video_thumb/1/img/poster.jpg"')
    expect(out).toContain('0:22')
    expect(out).not.toContain('<video')
    expect(out).not.toContain('video.twimg.com')
  })

  it('autoplay on: a lone video renders a muted looping <video> with the poster, above the card link', async () => {
    getTweet.mockResolvedValue(post({ quoted_tweet: undefined, mediaDetails: [{ ...video, video_info: { duration_millis: 22000, variants: [{ content_type: 'video/mp4', bitrate: 832000, url: 'https://video.twimg.com/a.mp4' }] } }] }))
    const out = await html({ autoplay: true })
    // The file is fetched without a Referer and played from a blob, so the address is data-src, not src.
    expect(out).toMatch(/<video[^>]*data-src="https:\/\/video\.twimg\.com\/a\.mp4"/)
    expect(out).not.toMatch(/<video[^>]*\ssrc=/)
    expect(out).toContain('poster="https://pbs.twimg.com/amplify_video_thumb/1/img/poster.jpg"')
    for (const attr of ['muted', 'loop', 'playsInline', 'preload="auto"']) expect(out).toContain(attr)
    expect(out).not.toMatch(/\sautoplay=/i)
  })

  it('autoplay on: the video is a sibling stacked above the card link (z-20 over z-10), not inside it', async () => {
    getTweet.mockResolvedValue(post({ quoted_tweet: undefined, mediaDetails: [{ ...video, video_info: { variants: [{ content_type: 'video/mp4', bitrate: 832000, url: 'https://video.twimg.com/a.mp4' }] } }] }))
    const out = await html({ autoplay: true })
    const link = out.match(/<a [^>]*class="[^"]*\bz-10\b[^"]*"[\s\S]*?<\/a>/)![0]
    expect(link).not.toContain('<video')
    expect(out.match(/<video[^>]*class="[^"]*\bz-20\b/)).not.toBeNull()
    expect(out.match(/<a /g)).toHaveLength(1)
  })

  it('autoplay off, hideMedia on, or a photo: no <video>', async () => {
    getTweet.mockResolvedValue(post({ quoted_tweet: undefined, mediaDetails: [video] }))
    expect(await html()).not.toContain('<video')
    expect(await html({ autoplay: true, hideMedia: true })).not.toContain('<video')
    getTweet.mockResolvedValue(post({ quoted_tweet: undefined, mediaDetails: [photo] }))
    expect(await html({ autoplay: true })).not.toContain('<video')
  })

  it('autoplay on: until the file is there the player ignores taps (poster only) and has no controls', async () => {
    getTweet.mockResolvedValue(post({ quoted_tweet: undefined, mediaDetails: [{ ...video, video_info: { variants: [{ content_type: 'video/mp4', bitrate: 832000, url: 'https://video.twimg.com/a.mp4' }] } }] }))
    const out = await html({ autoplay: true })
    expect(out).toMatch(/<video[^>]*class="[^"]*pointer-events-none/)
    expect(out).not.toMatch(/<video[^>]*\scontrols/)
  })

  it('a failed player renders no <video>, only the duration pill, so the card links as a plain one', () => {
    const props = { blobUrl: null, src: 'https://video.twimg.com/a.mp4', poster: 'p.jpg', width: 16, height: 9, label: 'x', pill: '0:22' }
    const failed = renderToStaticMarkup(createElement(TweetVideoView, { ...props, status: 'failed' }))
    expect(failed).not.toContain('<video')
    expect(failed).toContain('0:22')
    expect(renderToStaticMarkup(createElement(TweetVideoView, { ...props, pill: null, status: 'failed' }))).toBe('')
    const ready = renderToStaticMarkup(createElement(TweetVideoView, { ...props, blobUrl: 'blob:x', status: 'ready' }))
    expect(ready).toMatch(/<video[^>]*\scontrols/)
    expect(ready).not.toContain('pointer-events-none')
  })

  it('hideQuote on: the quoted post is not drawn at all, off: it is', async () => {
    getTweet.mockResolvedValue(post())
    const on = await html({ hideQuote: true })
    expect(on).not.toContain('ClaudeDevs')
    expect(on).not.toContain('You can now install Claude artifacts')
    expect(on).not.toContain('poster.jpg')
    expect(on).not.toContain('mt-3 overflow-hidden rounded-2xl border')
    expect(await html()).toContain('ClaudeDevs')
  })

  it('hideQuote on: the own text, media and stats stay, and the quoted post media never counts for autoplay', async () => {
    const quotedVideo = { ...video, media_url_https: 'https://pbs.twimg.com/amplify_video_thumb/9/img/quoted.jpg', video_info: { variants: [{ content_type: 'video/mp4', bitrate: 832000, url: 'https://video.twimg.com/quoted.mp4' }] } }
    const own = { ...video, video_info: { variants: [{ content_type: 'video/mp4', bitrate: 832000, url: 'https://video.twimg.com/own.mp4' }] } }
    getTweet.mockResolvedValue(post({ mediaDetails: [own], quoted_tweet: { ...quote, mediaDetails: [quotedVideo] } }))
    const out = await html({ autoplay: true, hideQuote: true })
    expect(out).toContain('data-src="https://video.twimg.com/own.mp4"')
    expect(out).toContain('I told you they will eat everything')
    expect(out).toContain('4.4K')
    expect(out).not.toContain('quoted.mp4')
    expect(out).not.toContain('quoted.jpg')
    // With the quote shown, its media is still only a poster, never a player.
    const shown = await html({ autoplay: true })
    expect(shown).toContain('quoted.jpg')
    expect(shown).not.toContain('quoted.mp4')
  })

  it('passes hideQuote from the block to the card', () => {
    const el = PortableTextRenderer({ value: [{ _type: 'tweet', _key: 't', url: URL_, hideQuote: true }] }) as any
    expect(JSON.stringify(el)).toContain('"hideQuote":true')
  })

  it('passes autoplay from the block to the card', () => {
    const el = PortableTextRenderer({ value: [{ _type: 'tweet', _key: 't', url: URL_, autoplay: true }] }) as any
    expect(JSON.stringify(el)).toContain('"autoplay":true')
  })

  it('shows photos with their alt text when media is on', async () => {
    getTweet.mockResolvedValue(post({ quoted_tweet: undefined, mediaDetails: [photo] }))
    const out = await html()
    expect(out).toContain('src="https://pbs.twimg.com/media/photo.jpg"')
    expect(out).toContain('alt="A chart"')
  })

  it('shows only text with hideMedia: no photos, posters or duration, for the post and the quote', async () => {
    getTweet.mockResolvedValue(post({ mediaDetails: [photo] }))
    const out = await html({ hideMedia: true })
    expect(out).toContain('I told you they will eat everything')
    expect(out).toContain('You can now install Claude artifacts as desktop apps.')
    expect(out).not.toContain('photo.jpg')
    expect(out).not.toContain('poster.jpg')
    expect(out).not.toContain('0:22')
    // Avatars are not post media and stay.
    expect(out).toContain('levelsio_bigger.jpg')
  })

  it('shows a stats row with only the numbers the data has: replies and likes', async () => {
    getTweet.mockResolvedValue(post({ quoted_tweet: undefined }))
    const out = await html()
    expect(out).toContain('>212<')
    expect(out).toContain('>4.4K<')
    expect(out).toContain('212 replies')
    expect(out).toContain('4421 likes')
    expect(out).not.toMatch(/repost|bookmark|views/i)
  })

  it('leaves out the stats row (and its hairline) when there are no counts, and a zero count', async () => {
    getTweet.mockResolvedValue(post({ quoted_tweet: undefined, conversation_count: 0, favorite_count: 0 }))
    expect(await html()).not.toMatch(/border-t[\s"]/)
    getTweet.mockResolvedValue(post({ quoted_tweet: undefined, conversation_count: 0 }))
    const out = await html()
    expect(out).toMatch(/border-t[\s"]/)
    expect(out).not.toContain('replies')
  })

  it('styles links and mentions without nesting anchors in the card link', async () => {
    getTweet.mockResolvedValue(
      post({
        quoted_tweet: undefined,
        text: 'hi @sama see https://t.co/abc',
        display_text_range: [0, 29],
        entities: {
          user_mentions: [{ indices: [3, 8] }],
          urls: [{ indices: [13, 29], display_url: 'example.com/x', expanded_url: 'https://example.com/x' }],
        },
      }),
    )
    const out = await html()
    expect(out).toContain('<span class="text-tweet-blue">@sama</span>')
    expect(out).toContain('example.com/x')
    expect(out.match(/<a /g)).toHaveLength(1)
  })

  it('falls back to a plain link for a deleted or protected post (nothing returned)', async () => {
    getTweet.mockResolvedValue(undefined)
    const out = await html({ caption: 'Levels on the launch' })
    expect(out).not.toContain('<article')
    expect(out).toContain(`href="${URL_}"`)
    expect(out).toContain('rel="noopener noreferrer"')
    expect(out).toContain('Levels on the launch<span class="sr-only"> (opens in a new tab)</span></a>')
  })

  it('falls back to a plain link when the endpoint fails or hangs, with a default label', async () => {
    getTweet.mockRejectedValue(new Error('Failed to fetch tweet'))
    const out = await html()
    expect(out).not.toContain('<article')
    expect(out).toContain(`href="${URL_}"`)
    expect(out).toContain('View this post on X<span')
  })
})

describe('PortableTextRenderer tweet block', () => {
  it('passes hideMedia from the block to the card', async () => {
    getTweet.mockResolvedValue(post({ quoted_tweet: undefined, mediaDetails: [photo] }))
    const el = PortableTextRenderer({ value: [{ _type: 'tweet', _key: 't', url: URL_, hideMedia: true }] }) as any
    expect(JSON.stringify(el)).toContain('"hideMedia":true')
  })

  const render = (...blocks: object[]) => renderToStaticMarkup(createElement(PortableTextRenderer, { value: blocks }))

  it.each([[undefined], [''], ['https://example.com/post'], ['javascript:alert(1)'], ['https://x.com/levelsio']])(
    'renders nothing for url %j',
    (url) => {
      expect(render({ _type: 'tweet', _key: 't', url })).toBe('')
    },
  )
})
