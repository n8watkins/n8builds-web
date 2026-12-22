import { describe, expect, it } from 'vitest'
import { mediaPaths } from '@/lib/media'
import { X_POSTS } from '@/lib/x-posts'
import { displayUrl, fromOembed, missingCopies } from '../../scripts/x-post.mjs'

/** What https://publish.x.com/oembed answered on 2026-12-22, and where its t.co links lead. */
const answer = (author_name: string, body: string, handle: string, id: string, day: string) => ({
  author_name,
  html: `<blockquote class="twitter-tweet" data-dnt="true"><p lang="en" dir="ltr">${body}</p>&mdash; ${author_name} (@${handle}) <a href="https://x.com/${handle}/status/${id}?ref_src=twsrc%5Etfw">${day}</a></blockquote>\n\n`,
})
const tco = (code: string) => `<a href="https://t.co/${code}">https://t.co/${code}</a>`
const LINKS: Record<string, string> = {
  'https://t.co/z7UXPYPCCx': 'https://patch.gg/play/blendi/small-magic',
  'https://t.co/yxPPWXFe2G': 'https://twitter.com/rehan_shei/status/2119855388988518794',
  'https://t.co/HalyjZwjxb': 'https://twitter.com/2024518793679294464/status/2125315491522650299',
  'https://t.co/DZNOm1B79n': 'https://twitter.com/claudedevs/status/2125315491522650299',
}
const resolve = async (address: string) => LINKS[address]
const RECORDED = {
  '2121594536153718972': answer(
    'Blendi',
    `i used fable 5.2 to make this wizard sandbox game in 1 day 🧙‍♂️<br><br>there are 7 spells right now, about 1800 physics pieces to destroy and zero 3D models or textures, it&#39;s ALL CODE, and runs in the browser.<br><br>open source and playable, go build something cool! ${tco('z7UXPYPCCx')} ${tco('yxPPWXFe2G')} <a href="https://t.co/yHYCl62Qbp">pic.twitter.com/yHYCl62Qbp</a>`,
    'BlendiByl',
    '2121594536153718972',
    'November 14, 2026',
  ),
  '2125508105262043195': answer('@levelsio', `I told you they will eat everything ${tco('DZNOm1B79n')}`, 'levelsio', '2125508105262043195', 'November 25, 2026'),
  '2125580011214393800': answer(
    'Aakash Gupta',
    `You can now type one sentence into Claude and get a real app on your Mac or PC. Apple never sees it, and Apple doesn&#39;t get a dime.<br><br>Anthropic&#39;s own demo was literally &quot;build me an app that tracks every piece of space junk in orbit.&quot; It came back as a desktop app with a spinning… ${tco('HalyjZwjxb')}`,
    'aakashgupta',
    '2125580011214393800',
    'November 25, 2026',
  ),
}

describe('the saved posts (data/x-posts.json)', () => {
  it.each(Object.entries(RECORDED))('%s has exactly the words, name, date and quote that X gives', async (id, recorded) => {
    const { post } = await fromOembed(recorded, id, resolve)
    expect(X_POSTS[id]).toMatchObject(post)
  })

  it.each(Object.entries(X_POSTS))('%s has its pictures in media/, with alt text and a plain date', (_id, post) => {
    const files = mediaPaths()
    for (const path of [post.avatar, post.badge, ...(post.media ?? []).map((m) => m.image)]) if (path) expect(files).toContain(path)
    for (const m of post.media ?? []) {
      expect(m.alt.length).toBeGreaterThan(10)
      // The one video host the Content Security Policy allows.
      if (m.video) expect(m.video).toMatch(/^https:\/\/video\.twimg\.com\//)
    }
    expect(post.date).toMatch(/^\d{4}-\d\d-\d\d$/)
  })
})

describe('fromOembed', () => {
  const read = (body: string, id = '1') => fromOembed(answer('A &amp; B', body, 'ab', id, 'May 1, 2026'), id, resolve)

  it('keeps mentions and hashtags as links, decodes entities, and reports a picture', async () => {
    const { post, hasMedia } = await read('hi <a href="https://x.com/sama?ref_src=x">@sama</a> 1 &lt; 2 <a href="https://t.co/p">pic.twitter.com/p</a>')
    expect(post).toEqual({ handle: 'ab', name: 'A & B', date: '2026-05-01', text: ['hi ', { link: '@sama' }, ' 1 < 2'] })
    expect(hasMedia).toBe(true)
  })

  it('drops a link to the post itself', async () => {
    expect((await read(`long… ${tco('DZNOm1B79n')}`, '2125315491522650299')).post).toEqual(expect.not.objectContaining({ quotes: expect.anything() }))
  })

  it('refuses markup or a shape it does not know, instead of saving altered words', async () => {
    await expect(read('one <b>two</b>')).rejects.toThrow('Unknown markup')
    await expect(read('&weird;')).rejects.toThrow('Unknown entity')
    await expect(fromOembed({ author_name: 'x', html: '<div></div>' }, '1', resolve)).rejects.toThrow('new shape')
  })
})

it('shortens an address the way X does', () => {
  expect(displayUrl('https://patch.gg/play/blendi/small-magic')).toBe('patch.gg/play/blendi/sm…')
  expect(displayUrl('https://www.example.com/')).toBe('example.com')
  expect(displayUrl('https://example.com/short')).toBe('example.com/short')
})

describe('missingCopies (npm run x-post -- check)', () => {
  const saved = { '1': {}, '2': { quotes: '3' } }
  const block = (id: string, extra = {}) => ({ _type: 'tweet', url: `https://x.com/a/status/${id}`, ...extra })
  const urls = (...blocks: object[]) => missingCopies([{ slug: 's', blocks }], saved).map((m: { url: string }) => m.url)

  it('names a post with no saved copy, and skips saved ones, unusable links and posts without a body', () => {
    expect(urls(block('1'), block('9'), { _type: 'tweet', url: 'https://example.com' })).toEqual(['https://x.com/a/status/9'])
    expect(missingCopies([{ slug: 's', blocks: null }], saved)).toEqual([])
  })

  it('names an unsaved quoted post only where it would show', () => {
    expect(urls(block('2'))).toEqual(['https://x.com/i/status/3'])
    expect(urls(block('2', { hideQuote: true }), block('2', { variant: 'comment' }))).toEqual([])
  })
})
