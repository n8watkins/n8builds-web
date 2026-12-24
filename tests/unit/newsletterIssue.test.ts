import { afterEach, describe, expect, it, vi } from 'vitest'
import { ISSUE_DESIGNS, opening, previewLine, renderIssueEmail, sanityIssueContent, sections, type BodyBlock, type IssueContent } from '@/lib/newsletter/issue'
import { kitTemplate } from '@/lib/newsletter/issueTemplate'
import { kitClient } from '@/lib/newsletter/kit'
import { KIT_TEMPLATE_NAME, postEmail, renderPostEmail, type NewsletterPost } from '@/lib/newsletter/posts'

/** The redesigned per-post emails (lib/newsletter/issue.ts). Nothing here reaches Kit or Sanity. */

vi.mock('@/lib/logger', () => ({ logger: { info: vi.fn(), notice: vi.fn(), warn: vi.fn(), error: vi.fn() } }))
afterEach(() => vi.unstubAllGlobals())

const words = (n: number, word = 'word') => `${Array.from({ length: n }, () => word).join(' ')}.`
const p = (text: string, extra: Partial<BodyBlock> = {}): BodyBlock => ({ _type: 'block', style: 'normal', children: [{ _type: 'span', text, marks: [] }], markDefs: [], ...extra })
const h2 = (text: string) => p(text, { style: 'h2' })

const post = (extra: Partial<NewsletterPost> = {}): NewsletterPost => ({
  _id: 'p1',
  title: 'My post',
  slug: 'my-post',
  publishedAt: '2026-12-03T17:00:00.000Z',
  excerpt: 'Why the numbers surprised me this time around.',
  coverUrl: 'https://cdn.sanity.io/images/abgyc32w/production/a-1600x900.png',
  coverAlt: 'A chart',
  ...extra,
})
const content = (extra: Partial<IssueContent> = {}): IssueContent => ({
  post: post(),
  body: [p(words(60)), h2('The numbers'), p(words(300)), h2('What broke'), h2('Sources')],
  earlier: post({ _id: 'p0', title: 'The one before', slug: 'before' }),
  ...extra,
})

/** A Kit with these email templates, by name. */
const kitWith = (templates: Record<string, number>) => ({ templateId: vi.fn(async (name: string) => templates[name] ?? null) })

describe('the live email', () => {
  it('is the digest with the moving header, in its Kit template', async () => {
    const { body, earlier } = content()
    vi.stubGlobal('fetch', async () => Response.json({ result: [{ body, earlier, tldr: 'In short.' }] }))
    const email = await postEmail(post(), kitWith({ [KIT_TEMPLATE_NAME]: 77 }))
    expect(email.templateId).toBe(77)
    expect(email.subject).toBe(post().title)
    for (const part of ['notions-wire.gif', 'In short.', 'data-email-button', 'The numbers', 'The one before']) expect(email.content).toContain(part)
  })

  it('is the plain one while the template is not in Kit, or Kit or the post cannot be read', async () => {
    const { body, earlier } = content()
    vi.stubGlobal('fetch', async () => Response.json({ result: [{ body, earlier }] }))
    expect(await postEmail(post(), kitWith({}))).toEqual(renderPostEmail(post()))
    expect(await postEmail(post(), { templateId: () => Promise.reject(new Error('kit down')) })).toEqual(renderPostEmail(post()))
    vi.stubGlobal('fetch', async () => new Response('', { status: 500 }))
    expect(await postEmail(post(), kitWith({ [KIT_TEMPLATE_NAME]: 77 }))).toEqual(renderPostEmail(post()))
  })

  it('has a plain version that needs nothing but the post', async () => {
    const fetched = vi.fn()
    vi.stubGlobal('fetch', fetched)
    const email = await postEmail(post({ title: 'Hello & <welcome>' }), kitWith({}), { design: 'plain' })
    expect(email).toEqual(renderPostEmail(post({ title: 'Hello & <welcome>' })))
    expect(fetched).not.toHaveBeenCalled()
    expect(email).toEqual({
      subject: 'Hello & <welcome>',
      content: [
        '<p><a href="https://n8builds.dev/blog/my-post"><img src="https://cdn.sanity.io/images/abgyc32w/production/a-1600x900.png?w=1200&amp;h=630&amp;fit=crop&amp;fm=jpg" alt="A chart" width="600" style="display:block;width:100%;max-width:600px;height:auto;border:0;" /></a></p>',
        '<h1><a href="https://n8builds.dev/blog/my-post">Hello &amp; &lt;welcome&gt;</a></h1>',
        '<p>Why the numbers surprised me this time around.</p>',
        '<p><a href="https://n8builds.dev/blog/my-post"><strong>Read the post on n8builds.dev</strong></a></p>',
        '<p>Or copy this link: https://n8builds.dev/blog/my-post</p>',
      ].join('\n'),
      previewText: 'Why the numbers surprised me this time around.',
      description: "N8's Notions post: my-post (p1)",
      thumbnailUrl: 'https://cdn.sanity.io/images/abgyc32w/production/a-1600x900.png?w=1200&h=630&fit=crop&fm=jpg',
      thumbnailAlt: 'A chart',
    })
  })

  it('can be a round-two design with its template id, and the plain one if the post cannot be read', async () => {
    const { body, earlier } = content()
    vi.stubGlobal('fetch', async () => Response.json({ result: [{ body, earlier }] }))
    const email = await postEmail(post(), kitWith({}), { design: 'issue', templateId: 42 })
    expect(email.templateId).toBe(42)
    expect(email.content).toContain('In this post')

    vi.stubGlobal('fetch', async () => new Response('', { status: 500 }))
    expect(await postEmail(post(), kitWith({}), { design: 'issue', templateId: 42 })).toEqual(renderPostEmail(post()))
  })

  it('names a template to Kit only when one is given', async () => {
    const bodies: Record<string, unknown>[] = []
    const kit = kitClient({
      apiKey: 'k',
      base: 'https://kit.test/v4',
      fetch: async (_, init) => {
        bodies.push(JSON.parse(String(init?.body)))
        return Response.json({ broadcast: { id: 1 } })
      },
    })!
    const input = { subject: 's', content: 'c', description: 'd', previewText: 'p', tagIds: ['1'] }
    await kit.createDraft(input)
    await kit.createDraft({ ...input, templateId: 42 })
    expect(bodies[0]).not.toHaveProperty('email_template_id')
    expect(bodies[1].email_template_id).toBe(42)
  })
})

describe('opening', () => {
  it('takes whole paragraphs up to the first heading, and skips pictures', () => {
    const body = [p(words(30, 'a')), { _type: 'image' }, p(words(30, 'b')), p(words(30, 'c')), h2('Next')]
    expect(opening(body, { min: 45, max: 130 })).toEqual([body[0], body[2]])
    expect(opening(body, { min: 500, max: 900 })).toEqual([body[0], body[2], body[3]])
  })

  it('stops before a paragraph that is too long, at a video, and never on a line that introduces a list', () => {
    expect(opening([p(words(30)), p(words(200))], { min: 45, max: 130 })).toHaveLength(1)
    expect(opening([p(words(30)), { _type: 'youtube' }, p(words(30))], { min: 45, max: 130 })).toHaveLength(1)
    expect(opening([p(words(30)), p('Three of them:'), h2('Next')], { min: 45, max: 130 })).toHaveLength(1)
    expect(opening([h2('First')], { min: 45, max: 130 })).toEqual([])
    expect(opening([p(words(5000))], { min: 45, max: 130 })).toEqual([])
  })
})

describe('previewLine', () => {
  it('is the excerpt with the reading time', () => {
    expect(previewLine(content(), 'something else')).toBe('Why the numbers surprised me this time around. 2 min read.')
  })

  it('never repeats what the email opens with', () => {
    const c = content({ post: post({ excerpt: 'It costs more to run. Here are my measured numbers, native against webview.' }) })
    expect(previewLine(c, 'It costs more to run, so I build native.')).toBe('Here are my measured numbers, native against webview. 2 min read.')
    expect(previewLine(content(), 'Why the numbers surprised me this time around. More.')).toBe('Inside: The numbers · What broke. 2 min read.')
  })

  it('is cut at a clause or a word, and has something to say for an empty post', () => {
    const long = previewLine(content({ post: post({ excerpt: 'x'.repeat(9) + ' yy'.repeat(100) }) }), '')
    expect(long.length).toBeLessThanOrEqual(140)
    expect(long).toMatch(/ yy…$/)
    expect(previewLine(content({ body: [], post: post({ excerpt: null }) }), '')).toBe("A new post on N8's Notions.")
  })
})

describe.each(ISSUE_DESIGNS)('the %s email', (design) => {
  const render = (extra: Partial<IssueContent> = {}) => renderIssueEmail(content(extra), design)

  it('has the title, one button to the post, and the title as its subject', () => {
    const email = render()
    expect(email.subject).toBe('My post')
    expect(email.content.match(/<h1/g)).toHaveLength(1)
    expect(email.content.match(/data-email-button/g)).toHaveLength(1)
    expect(email.content).toMatch(/<a href="https:\/\/n8builds\.dev\/blog\/my-post" data-email-button/)
    expect(sections(content().body).map((s) => s.text)).toEqual(['The numbers', 'What broke'])
  })

  it('escapes everything from the post, and lets no Liquid or unsafe link through', () => {
    const nasty = '<script>alert(1)</script> & "q" {{ subscriber.email_address }} {% if x %}'
    const link = (href: string, key: string): BodyBlock => ({ _type: 'block', style: 'normal', children: [{ text: 'here', marks: [key, 'strong'] }], markDefs: [{ _key: key, _type: 'link', href }] })
    const email = render({
      post: post({ title: nasty, excerpt: nasty, coverAlt: nasty }),
      tldr: nasty,
      body: [p(nasty), link('javascript:alert(1)', 'x'), link('/blog/other', 'y'), link('https://a.b/?q="><i>', 'z'), h2(nasty), h2('Two')],
      earlier: post({ title: nasty }),
    })
    expect(email.content).not.toContain('<script')
    expect(email.content).not.toContain('javascript:')
    expect(email.content).not.toContain('<i>')
    expect(email.content).not.toMatch(/\{\{|\{%/)
    expect(email.subject + email.previewText).not.toMatch(/\{\{|\{%/)
    if (design !== 'digest') expect(email.content).toContain('href="https://n8builds.dev/blog/other"')
  })

  it('reads right without a cover, excerpt, body or earlier post', () => {
    const email = render({ post: post({ coverUrl: null, excerpt: null }), body: [], earlier: null })
    expect(email.content).not.toMatch(/undefined|null|NaN|min read/)
    expect(email.content).not.toMatch(/<p[^>]*><\/p>|<h2/)
    expect(email.content).not.toContain('cdn.sanity.io')
    expect(email.content).toContain('data-email-button')
    expect(email.thumbnailUrl).toBeNull()
    expect(render({ post: post({ coverUrl: 'https://evil.test/x.png' }) }).content).not.toContain('evil.test')
  })

  it('is built for mail clients: inline styles, own fonts, allowed images with alt text', () => {
    const { content: html } = render()
    expect(html).not.toMatch(/<div|<style|<script|<svg|position:|display:flex/)
    for (const [img] of html.matchAll(/<img [^>]*>/g)) {
      expect(img).toMatch(/src="https:\/\/(cdn\.sanity\.io|n8builds\.dev\/email)\//)
      expect(img).toMatch(/ alt="/)
    }
    // Kit's stock templates restyle bare tags: links name their font and border, text its font.
    for (const [a] of html.matchAll(/<a [^>]*>/g)) expect(a).toMatch(/font-family:.*border(-bottom)?:0/)
    for (const [tag] of html.matchAll(/<(h1|h2|strong|em|code) [^>]*>/g)) expect(tag).toContain('font-family:')
    // Tables balance.
    for (const tag of ['table', 'tr', 'td', 'a', 'p']) expect(html.match(new RegExp(`<${tag}[ >]`, 'g'))?.length ?? 0).toBe(html.match(new RegExp(`</${tag}>`, 'g'))?.length ?? 0)
  })

  it('stays far under the 102 KB at which Gmail clips, whatever the post', () => {
    const body = [...Array.from({ length: 60 }, () => p(words(40, 'overwhelming'))), ...Array.from({ length: 80 }, (_, i) => h2(`${i} ${words(60)}`))]
    const email = render({ post: post({ title: words(40), excerpt: words(80) }), body })
    expect(new TextEncoder().encode(email.content + kitTemplate(design)).length).toBeLessThan(40_000)
  })

  it('has a Kit template with every variable Kit requires', () => {
    const template = kitTemplate(design)
    for (const name of ['message_content', 'unsubscribe_url', 'subscriber_preferences_url', 'address']) expect(template.match(new RegExp(`\\{\\{ ${name} \\}\\}`, 'g'))).toHaveLength(1)
  })
})

describe('sanityIssueContent', () => {
  it('asks for published documents only, by id', async () => {
    let url: URL | undefined
    const f: typeof fetch = async (input) => {
      url = new URL(String(input))
      return Response.json({ result: [{ tldr: 'Short.', body: null, earlier: null }] })
    }
    expect(await sanityIssueContent(post(), f)).toEqual({ post: post(), tldr: 'Short.', body: [], earlier: null })
    expect(url!.searchParams.get('perspective')).toBe('published')
    expect(url!.searchParams.get('$id')).toBe('"p1"')
    await expect(sanityIssueContent(post(), async () => Response.json({ result: [] }))).rejects.toThrow('not found')
  })
})
