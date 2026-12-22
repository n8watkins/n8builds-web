import { statSync } from 'node:fs'
import sharp from 'sharp'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { PREVIEW_LESSONS } from '@/app/preview/newsletter-email-3/previewLessons'
import { WIRE, digestText, renderDigestEmail, summary } from '@/lib/newsletter/digestEmail'
import { NAVY, type BodyBlock, type IssueContent } from '@/lib/newsletter/issue'
import { digestTemplate } from '@/lib/newsletter/issueTemplate'
import { POST_EMAIL, type NewsletterPost } from '@/lib/newsletter/posts'
import { splitSentences } from '@/lib/newsletter/sentences'

/** The third round of the per-post email (lib/newsletter/digestEmail.ts). Nothing here reaches Kit or Sanity. */

vi.mock('@/lib/logger', () => ({ logger: { info: vi.fn(), notice: vi.fn(), warn: vi.fn(), error: vi.fn() } }))
afterEach(() => vi.unstubAllGlobals())

const words = (n: number, word = 'word') => `${Array.from({ length: n }, () => word).join(' ')}.`
const p = (text: string, extra: Partial<BodyBlock> = {}): BodyBlock => ({ _type: 'block', style: 'normal', children: [{ _type: 'span', text, marks: [] }], markDefs: [], ...extra })
const h2 = (text: string) => p(text, { style: 'h2' })
const cover = (size: string) => `https://cdn.sanity.io/images/abgyc32w/production/a-${size}.png`

const post = (extra: Partial<NewsletterPost> = {}): NewsletterPost => ({
  _id: 'p1',
  title: 'My post',
  slug: 'my-post',
  publishedAt: '2026-12-03T17:00:00.000Z',
  excerpt: 'Why the numbers surprised me this time around.',
  coverUrl: cover('1600x900'),
  coverAlt: 'A chart',
  ...extra,
})
const content = (extra: Partial<IssueContent> = {}): IssueContent => ({
  post: post(),
  body: [p(words(500)), h2('The numbers'), h2('What broke'), h2('Sources')],
  earlier: post({ _id: 'p0', title: 'The one before', slug: 'before' }),
  ...extra,
})
const html = (extra: Partial<IssueContent> = {}, options = {}) => renderDigestEmail(content(extra), options).content

/** WCAG contrast of two #rrggbb colors. */
function contrast(a: string, b: string): number {
  const light = (hex: string) => {
    const [r, g, bl] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl
  }
  const [hi, lo] = [light(a), light(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

it('changes nothing for subscribers: they still get the plain email', () => {
  expect(POST_EMAIL).toEqual({ design: 'plain' })
})

describe('splitSentences', () => {
  it('keeps sentences whole', () => {
    expect(splitSentences('One here.  Two, e.g. This one? "Three!" 4 is last.')).toEqual(['One here.', 'Two, e.g. This one?', '"Three!"', '4 is last.'])
    expect(splitSentences('I use Node 22.19 and n8builds.dev daily. Dr. Smith does not.')).toEqual(['I use Node 22.19 and n8builds.dev daily.', 'Dr. Smith does not.'])
    expect(splitSentences('J. Smith said so. So do I. Then stop')).toEqual(['J. Smith said so.', 'So do I.', 'Then stop'])
    expect(splitSentences('  ')).toEqual([])
  })
})

describe('summary', () => {
  it('is the TL;DR in three whole sentences at most, two when three run long, else the excerpt', () => {
    expect(summary(content({ tldr: 'One.\n\nTwo. Three. Four.' }))).toEqual({ text: 'One. Two. Three.', isTldr: true })
    const long = `W${words(24)}`
    expect(summary(content({ tldr: `${long} ${long} ${long}` }))!.text).toBe(`${long} ${long}`)
    expect(summary(content({ tldr: ' ' }))).toEqual({ text: 'Why the numbers surprised me this time around.', isTldr: false })
    expect(summary(content({ post: post({ excerpt: null }) }))).toBeNull()
  })

  it('is labeled TL;DR only when it is one', () => {
    expect(html({ tldr: 'Short.' })).toContain('>TL;DR<')
    expect(html()).not.toContain('TL;DR')
  })
})

describe('the email', () => {
  it('goes cover, title, minutes, summary, button, points, previous post', () => {
    const out = html({ tldr: 'In short.' })
    const order = ['notions-wire.gif', 'cdn.sanity.io', '<h1', 'min read', 'In short.', 'data-email-button', 'In this post', 'Previous post:'].map((s) => out.indexOf(s))
    expect(order).not.toContain(-1)
    expect(order).toEqual([...order].sort((a, b) => a - b))
    expect(out.match(/<h1/g)).toHaveLength(1)
    expect(out.match(/data-email-button/g)).toHaveLength(1)
    expect(out).toMatch(/<a href="https:\/\/n8builds\.dev\/blog\/my-post" data-email-button/)
    expect(renderDigestEmail(content()).subject).toBe('My post')
  })

  it('has "What you\'ll learn" only with written lines, three at most; other posts show their sections', () => {
    const learned = html({}, { lessons: ['First.', ' ', 'Second.', 'Third.', 'Fourth.'] })
    expect(learned).toContain('What you&#39;ll learn')
    expect(learned).toContain('Third.')
    expect(learned).not.toMatch(/Fourth|In this post|The numbers/)

    const body = ['One', 'Two', 'Three', 'Four', 'Five', 'Sources'].map(h2)
    const listed = html({ body })
    expect(listed).toContain('In this post')
    expect(listed).toContain('href="https://n8builds.dev/blog/my-post#three"')
    expect(listed).toContain('and 2 more')
    expect(listed).not.toMatch(/>Four<|learn/)
    expect(html({ body: [h2('Only one')] })).not.toContain('<h2')
  })

  it('never crops the cover: a wide chart keeps its shape, a tall picture sits whole in a square', () => {
    const wide = html({ post: post({ coverUrl: cover('2400x600') }) })
    expect(wide).toMatch(/a-2400x600\.png\?w=1200&amp;fit=max[^>]* width="600" height="150"/)
    const tall = html({ post: post({ coverUrl: cover('900x1600') }) })
    expect(tall).toMatch(/w=1200&amp;h=1200&amp;fit=fill&amp;bg=0b1322[^>]* width="600" height="600"/)
    expect(wide + tall).not.toMatch(/fit=crop|null|NaN/)
  })

  it('has a moving header or a still one, both without words for a screen reader', () => {
    const moving = html()
    expect(moving).toMatch(/<picture><source media="\(prefers-reduced-motion: reduce\)" srcset="https:\/\/n8builds\.dev\/email\/notions-wire\.png"><img src="https:\/\/n8builds\.dev\/email\/notions-wire\.gif" alt="" /)
    const still = html({}, { still: true })
    expect(still).not.toMatch(/\.gif|<picture/)
    expect(still).toContain('<img src="https://n8builds.dev/email/notions-wire.png" alt=""')
    expect(moving.replace(/<[^>]+>/g, '')).toContain('N8&#39;s Notions')
  })

  it('escapes everything from the post, and lets no Liquid through', () => {
    const nasty = '<script>alert(1)</script> & "q" {{ subscriber.email_address }} {% if x %}'
    const c = content({ post: post({ title: nasty, excerpt: nasty, coverAlt: nasty }), tldr: nasty, body: [p(nasty), h2(nasty), h2('Two')], earlier: post({ title: nasty }) })
    for (const lessons of [undefined, [nasty]]) {
      const email = renderDigestEmail(c, { lessons })
      expect(email.content).not.toContain('<script')
      expect(email.content + email.subject + email.previewText + digestText(c, { lessons })).not.toMatch(/\{\{|\{%/)
    }
  })

  it('reads right without a cover, excerpt, body or earlier post', () => {
    const bare = { post: post({ coverUrl: null, excerpt: null }), body: [], earlier: null }
    const out = html(bare)
    expect(out).not.toMatch(/undefined|null|NaN|min read|Previous|cdn\.sanity\.io|<h2/)
    expect(out).toContain('data-email-button')
    expect(html({ post: post({ coverUrl: 'https://evil.test/x-10x10.png' }) })).not.toContain('evil.test')
    expect(digestText(content(bare))).not.toMatch(/undefined|null|NaN|\n{3}/)
  })

  it('is built for mail clients: inline styles, own fonts, no gradient behind text, tables that balance', () => {
    const out = html({ tldr: 'Short.' })
    expect(out).not.toMatch(/<div|<style|<script|<svg|position:|display:flex|gradient|background-clip/)
    for (const [img] of out.matchAll(/<img [^>]*>/g)) expect(img).toMatch(/src="https:\/\/(cdn\.sanity\.io|n8builds\.dev\/email)\/[^>]* alt="/)
    for (const [a] of out.matchAll(/<a [^>]*>/g)) expect(a).toMatch(/font-family:.*border(-bottom)?:0/)
    for (const [tag] of out.matchAll(/<(h1|h2|p) [^>]*>/g)) expect(tag).toContain('font-family:')
    for (const tag of ['table', 'tr', 'td', 'a', 'p', 'span', 'picture']) expect(out.match(new RegExp(`<${tag}[ >]`, 'g'))?.length ?? 0, tag).toBe(out.match(new RegExp(`</${tag}>`, 'g'))?.length ?? 0)
  })

  it('has text at 4.5:1 or more, on the navy, in the box and on the button', () => {
    const out = html({ tldr: 'Short.' })
    const colors = [...new Set([...out.matchAll(/[;"]color:(#[0-9a-f]{6})/g)].map((m) => m[1]))].filter((c) => c !== NAVY.page)
    expect(colors.length).toBeGreaterThan(8)
    for (const color of colors) expect(contrast(color, NAVY.page), color).toBeGreaterThanOrEqual(4.5)
    expect(contrast('#e2e8f0', '#051622')).toBeGreaterThanOrEqual(4.5)
    expect(contrast('#00d3f2', '#051622')).toBeGreaterThanOrEqual(4.5)
    // The button, and the button under a pointer.
    expect(out).toMatch(/bgcolor="#00d3f2"[^>]*><a [^>]*color:#050812/)
    for (const cyan of ['#00d3f2', '#53eafd']) expect(contrast(NAVY.page, cyan)).toBeGreaterThanOrEqual(4.5)
  })

  it('stays far under the 102 KB at which Gmail clips, whatever the post', () => {
    const body = Array.from({ length: 80 }, (_, i) => h2(`${i} ${words(60)}`))
    const email = renderDigestEmail(content({ post: post({ title: words(40), excerpt: words(80) }), body }))
    expect(new TextEncoder().encode(email.content + digestTemplate()).length).toBeLessThan(40_000)
  })

  it('has a plain-text version with the same words', () => {
    expect(digestText(content({ tldr: 'In short.' }), { lessons: ['How it works'] })).toBe(
      [
        "N8's Notions, Dec 3, 2026",
        'My post\n2 min read',
        'TL;DR: In short.',
        'Read the full post:\nhttps://n8builds.dev/blog/my-post',
        "What you'll learn\n- How it works",
        'Previous post: The one before\nhttps://n8builds.dev/blog/before',
      ].join('\n\n')
    )
  })

  it('has a Kit template with every variable Kit requires', () => {
    for (const name of ['message_content', 'unsubscribe_url', 'subscriber_preferences_url', 'address']) expect(digestTemplate().match(new RegExp(`\\{\\{ ${name} \\}\\}`, 'g'))).toHaveLength(1)
  })

  it('keeps the drafted lines short, three to a post', () => {
    for (const lines of Object.values(PREVIEW_LESSONS)) {
      expect(lines.length).toBeLessThanOrEqual(3)
      for (const line of lines) expect(line.length).toBeLessThanOrEqual(110)
    }
  })
})

describe('the moving line (scripts/gen-email-wire.mjs)', () => {
  const file = `public/email/${WIRE.moving}`

  it('is small, twice its display size, see-through, and loops with a rest', async () => {
    expect(statSync(file).size).toBeLessThan(150 * 1024)
    const gif = await sharp(file, { animated: true }).metadata()
    expect([gif.width, gif.pageHeight]).toEqual([WIRE.width * 2, WIRE.height * 2])
    expect(gif.hasAlpha).toBe(true)
    expect(gif.loop).toBe(0)
    expect(gif.delay!.at(-1)).toBeGreaterThanOrEqual(3000)
    const still = await sharp(`public/email/${WIRE.still}`).metadata()
    expect([still.width, still.height]).toEqual([WIRE.width * 2, WIRE.height * 2])
  })

  it('starts and ends on the whole line at rest', async () => {
    const { pages } = await sharp(file, { animated: true }).metadata()
    const pixels = (page: number) => sharp(file, { page }).ensureAlpha().raw().toBuffer()
    const [first, last] = [await pixels(0), await pixels(pages! - 1)]
    expect(first.equals(last)).toBe(true)
    const drawn = Array.from({ length: first.length / 4 }, (_, i) => first[i * 4 + 3]).filter(Boolean).length
    expect(drawn).toBeGreaterThan(WIRE.width * 2)
  })
})
