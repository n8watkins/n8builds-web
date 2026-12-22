import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const captureMessage = vi.hoisted(() => vi.fn())
vi.mock('@sentry/nextjs', () => ({ captureMessage }))

import { PortableTextRenderer } from '@/components/blog/portable-text'
import { TweetVideoView } from '@/components/blog/tweet-video'
import { X_POSTS, type XPost } from '@/lib/x-posts'

const BLENDI = '2121594536153718972'
const BLENDI_URL = `https://x.com/BlendiByl/status/${BLENDI}`
const VIDEO = 'https://video.twimg.com/a.mp4'
// Any files that are really in media/ (lib/media.ts throws for one that is not).
const PICTURE = `/x-posts/${BLENDI}/1.webp`
const AVATAR = `/x-posts/${BLENDI}/avatar.webp`

const photo = { type: 'photo' as const, image: PICTURE, width: 1200, height: 675, alt: 'A chart' }
const video = { type: 'video' as const, image: PICTURE, width: 1200, height: 675, alt: 'A still', duration: '0:22', video: VIDEO }
const make = (extra: Partial<XPost> = {}): XPost => ({
  handle: 'maker',
  name: 'A Maker',
  verified: 'blue',
  avatar: AVATAR,
  date: '2026-11-25',
  text: ['hi ', { link: '@sama' }, ' look'],
  ...extra,
})

/** Saves a post for one test. */
const added: string[] = []
const save = (id: string, extra?: Partial<XPost>) => {
  X_POSTS[id] = make(extra)
  added.push(id)
}

const render = (...blocks: object[]) => renderToStaticMarkup(createElement(PortableTextRenderer, { value: blocks }))
const card = (id: string, extra: object = {}) => render({ _type: 'tweet', _key: 't', url: `https://x.com/maker/status/${id}`, ...extra })

beforeEach(() => {
  captureMessage.mockReset()
  vi.spyOn(console, 'error').mockImplementation(() => {})
  // No card may ask anybody for anything while the page renders.
  vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new Error('no network'))))
})
afterEach(() => {
  expect(fetch).not.toHaveBeenCalled()
  vi.unstubAllGlobals()
  for (const id of added.splice(0)) delete X_POSTS[id]
})

describe('the X post card', () => {
  it('shows the Beyond Prompting post from its saved copy: author, text, poster, date, link and caption', () => {
    const out = render({ _type: 'tweet', _key: 't', url: BLENDI_URL, autoplay: true, hideQuote: true, caption: 'A wizard sandbox game' })
    expect(out).toContain('>Blendi<')
    expect(out).toContain('@BlendiByl')
    expect(out).toContain('i used fable 5.2 to make this wizard sandbox game in 1 day 🧙‍♂️\n\nthere are 7 spells right now')
    expect(out).toContain('<span class="text-tweet-blue">patch.gg/play/blendi/sm…</span>')
    expect(out).toContain('Nov 14, 2026')
    expect(out).toMatch(/<figcaption[^>]*>A wizard sandbox game</)
    expect(out).toContain(`href="${BLENDI_URL}" target="_blank" rel="noopener noreferrer"`)
    expect(out).toContain('(opens in a new tab)')
    expect(out).toMatch(/<img[^>]*alt="A game seen in first person/)
    expect(out).toContain('data-src="https://video.twimg.com/amplify_video/')
    expect(captureMessage).not.toHaveBeenCalled()
  })

  it('takes every picture from this site and shows no counts, which would go stale', () => {
    const out = render({ _type: 'tweet', _key: 't', url: BLENDI_URL, autoplay: true, hideQuote: true })
    expect(out).not.toContain('pbs.twimg.com')
    expect(out).not.toMatch(/replies|likes/)
  })

  it('has no caption element when none is given', () => {
    save('11')
    expect(card('11')).not.toContain('figcaption')
  })

  it('styles links and mentions without nesting anchors in the card link', () => {
    save('12')
    const out = card('12')
    expect(out).toContain('hi <span class="text-tweet-blue">@sama</span> look')
    expect(out.match(/<a /g)).toHaveLength(1)
  })

  it('shows a photo with its alt text, and a video as a poster with its length', () => {
    save('13', { media: [photo] })
    expect(card('13', { autoplay: true })).toContain('alt="A chart"')
    expect(card('13', { autoplay: true })).not.toContain('<video')
    save('14', { media: [video] })
    const out = card('14')
    expect(out).toContain('0:22')
    expect(out).not.toContain('<video')
  })

  it('autoplay on: a lone video is a muted looping player above the card link, not inside it', () => {
    save('15', { media: [video] })
    const out = card('15', { autoplay: true })
    // The file is fetched without a Referer and played from a blob, so the address is data-src, not src.
    expect(out).toMatch(/<video[^>]*data-src="https:\/\/video\.twimg\.com\/a\.mp4"/)
    expect(out).not.toMatch(/<video[^>]*\ssrc=/)
    expect(out).toMatch(/<video[^>]*class="[^"]*\bz-20\b/)
    expect(out).toMatch(/<video[^>]*class="[^"]*pointer-events-none/)
    for (const attr of ['poster="', 'muted', 'loop', 'playsInline', 'preload="auto"']) expect(out).toContain(attr)
    expect(out).not.toMatch(/\sautoplay=|<video[^>]*\scontrols/i)
    expect(out.match(/<a [\s\S]*?<\/a>/)![0]).not.toContain('<video')
  })

  it('autoplay on, but media hidden or several items: no player', () => {
    save('16', { media: [video] })
    const hidden = card('16', { autoplay: true, hideMedia: true })
    expect(hidden).not.toMatch(/<video|alt="A still"|0:22/)
    expect(hidden).toContain('hi ')
    save('17', { media: [video, { ...photo, image: AVATAR }] })
    expect(card('17', { autoplay: true })).not.toContain('<video')
  })

  it('draws a saved quoted post in its box, and nothing of it with "Hide the quoted post" on', () => {
    save('18', { quotes: '19' })
    save('19', { name: 'Quoted Person', handle: 'quoted', text: ['the quoted words'], media: [video] })
    const out = card('18', { autoplay: true })
    expect(out).toContain('Quoted Person')
    expect(out).toContain('the quoted words')
    expect(out).toContain('Nov 25')
    // The quoted post's video is only ever a poster.
    expect(out).toContain('0:22')
    expect(out).not.toContain('<video')
    expect(card('18', { hideMedia: true })).not.toContain('0:22')
    expect(card('18', { hideQuote: true })).not.toMatch(/Quoted Person|the quoted words|0:22/)
  })

  it('says so, and raises an alert, when the quoted post has no saved copy', () => {
    save('20', { quotes: '9020' })
    expect(card('20')).toContain('Quotes another post on X')
    expect(captureMessage).toHaveBeenCalledTimes(1)
    expect(captureMessage.mock.calls[0][0]).toContain('9020')
  })
})

describe('a post with no saved copy', () => {
  it('is a card in the same look that says whose post it is and links to it, with the caption', () => {
    const out = card('9001', { caption: 'A maker on the launch' })
    expect(out).toContain('<article')
    expect(out).toContain('@maker on X')
    expect(out).toContain('Read the post on X')
    expect(out).toContain('href="https://x.com/maker/status/9001" target="_blank" rel="noopener noreferrer"')
    expect(out).toMatch(/<figcaption[^>]*>A maker on the launch</)
  })

  it('names nobody when the link does not', () => {
    expect(render({ _type: 'tweet', _key: 't', url: 'https://x.com/i/web/status/9002' })).toContain('A post on X')
  })

  it('raises one alert per post however often the page renders, all in one Sentry issue', () => {
    for (let i = 0; i < 5; i++) card('9003')
    card('9004')
    expect(captureMessage).toHaveBeenCalledTimes(2)
    const [first, second] = captureMessage.mock.calls
    expect(first[0]).toContain('9003')
    expect(first[1]).toMatchObject({ level: 'warning' })
    expect(second[1].fingerprint).toEqual(first[1].fingerprint)
  })
})

describe('the video player', () => {
  const props = { blobUrl: null, src: VIDEO, poster: 'p.jpg', width: 16, height: 9, label: 'x', pill: '0:22' }

  it('when it failed, renders no <video>, only the duration pill, so the card links as a plain one', () => {
    const failed = renderToStaticMarkup(createElement(TweetVideoView, { ...props, status: 'failed' }))
    expect(failed).not.toContain('<video')
    expect(failed).toContain('0:22')
    expect(renderToStaticMarkup(createElement(TweetVideoView, { ...props, pill: null, status: 'failed' }))).toBe('')
  })

  it('has controls once the file is there', () => {
    const ready = renderToStaticMarkup(createElement(TweetVideoView, { ...props, blobUrl: 'blob:x', status: 'ready' }))
    expect(ready).toMatch(/<video[^>]*\scontrols/)
    expect(ready).not.toContain('pointer-events-none')
  })
})

describe('PortableTextRenderer tweet block', () => {
  it.each([[undefined], [''], ['https://example.com/post'], ['javascript:alert(1)'], ['https://x.com/levelsio']])(
    'renders nothing for url %j',
    (url) => {
      expect(render({ _type: 'tweet', _key: 't', url })).toBe('')
    },
  )
})
