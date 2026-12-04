import { describe, expect, it } from 'vitest'
import { postMarkdown } from '@/lib/post-markdown'
import { emailShareUrl, linkedInShareUrl, markdownPath } from '@/components/blog/ShareBar'

const URL_ = 'https://n8builds.dev/blog/hello'
const span = (t: string, marks: string[] = []) => ({ _type: 'span', text: t, marks })
const block = (style: string, children: unknown[], extra: Record<string, unknown> = {}) => ({
  _type: 'block',
  style,
  children,
  markDefs: [],
  ...extra,
})
const para = (t: string) => block('normal', [span(t)])
const md = (body: unknown[], post: Record<string, unknown> = {}) =>
  postMarkdown({ title: 'Hello', publishedAt: '2026-12-01T10:00:00Z', body, ...post }, URL_)

describe('postMarkdown header', () => {
  it('starts with the title, excerpt, byline with date, link and the TL;DR', () => {
    const out = md([para('Body.')], { excerpt: 'A short one.', author: 'Ada', tldr: 'Short version.' })
    expect(out).toBe(
      [
        '# Hello',
        'A short one.',
        `By Ada, Dec 1, 2026\n\n${URL_}`,
        '**TL;DR:** Short version.',
        'Body.',
      ].join('\n\n') + '\n'
    )
  })

  it('falls back to the default author and leaves out what is missing', () => {
    const out = postMarkdown({ title: 'Hi' }, URL_)
    expect(out).toBe(`# Hi\n\nBy Nathan "n8" Watkins\n\n${URL_}\n`)
  })

  it('does not throw on an empty post, a bad date or a non-array body', () => {
    expect(() => postMarkdown({}, URL_)).not.toThrow()
    expect(() => postMarkdown({ title: 'x', publishedAt: 'nope', body: 'oops' as never }, URL_)).not.toThrow()
    expect(md([])).not.toContain('undefined')
  })
})

describe('postMarkdown body', () => {
  it('writes headings (h1 and h2 share a level, as on the page), paragraphs and quotes', () => {
    const out = md([
      block('h1', [span('One')]),
      block('h2', [span('Two')]),
      block('h3', [span('Three')]),
      block('h4', [span('Four')]),
      para('Plain.'),
      block('blockquote', [span('Quoted')]),
    ])
    expect(out).toContain('\n\n## One\n\n## Two\n\n### Three\n\n#### Four\n\nPlain.\n\n> Quoted\n')
  })

  it('treats an unknown block style as a paragraph and drops empty blocks', () => {
    const out = md([block('mystery', [span('Text')]), block('normal', [span('  ')])])
    expect(out.endsWith('\n\nText\n')).toBe(true)
  })

  it('writes strong, em, code and link marks', () => {
    const out = md([
      block(
        'normal',
        [span('a '), span('bold', ['strong']), span(' and '), span('slanted ', ['em']), span('fn()', ['code']), span(' see '), span('here', ['k1'])],
        { markDefs: [{ _key: 'k1', _type: 'link', href: 'https://example.com/a_(b)' }] }
      ),
    ])
    expect(out).toContain('a **bold** and *slanted* `fn()` see [here](https://example.com/a_%28b%29)')
  })

  it('keeps spaces outside a mark and nests strong inside a link', () => {
    const out = md([
      block('normal', [span('x '), span(' bold ', ['strong']), span('both', ['strong', 'k1'])], {
        markDefs: [{ _key: 'k1', _type: 'link', href: 'https://example.com' }],
      }),
    ])
    expect(out).toContain('x  **bold** [**both**](https://example.com)')
  })

  it('handles backticks inside code spans', () => {
    expect(md([block('normal', [span('a`b', ['code'])])])).toContain('``a`b``')
  })

  it('writes bullet and numbered lists with nesting, and separates them from the text', () => {
    const item = (t: string, listItem: string, level = 1) => block('normal', [span(t)], { listItem, level })
    const out = md([
      para('Before'),
      item('one', 'bullet'),
      item('inner', 'bullet', 2),
      item('two', 'bullet'),
      para('Between'),
      item('first', 'number'),
      item('second', 'number'),
    ])
    expect(out).toContain('Before\n\n- one\n  - inner\n- two\n\nBetween\n\n1. first\n2. second\n')
  })

  it('writes an image with its caption in italics, and skips one without a url', () => {
    const out = md([
      { _type: 'image', url: 'https://cdn.example/a.png', alt: 'A [chart]', caption: 'Sales *up*' },
      { _type: 'image', alt: 'no url' },
      { _type: 'image', url: 'https://cdn.example/b.png' },
    ])
    expect(out).toContain('![A chart](https://cdn.example/a.png)\n\n*Sales \\*up\\**\n\n![](https://cdn.example/b.png)\n')
    expect(out).not.toContain('no url')
  })

  it('writes the still version of an animated image when there is one', () => {
    const out = md([{ _type: 'image', url: 'https://cdn.example/anim.svg', stillUrl: 'https://cdn.example/still.png', alt: 'Flow' }])
    expect(out).toContain('![Flow](https://cdn.example/still.png)')
    expect(out).not.toContain('anim.svg')
  })

  it('writes a code block with its language and a fence longer than any inside', () => {
    const out = md([{ _type: 'code', language: 'ts', code: 'const a = 1\n' }, { _type: 'code', code: '```\nx\n```' }, { _type: 'code', code: '  ' }])
    expect(out).toContain('```ts\nconst a = 1\n```')
    expect(out).toContain('````\n```\nx\n```\n````')
  })

  it('writes YouTube and X posts as plain links with their caption', () => {
    const out = md([
      { _type: 'youtube', url: 'https://youtu.be/dQw4w9WgXcQ?t=5', caption: 'The video' },
      { _type: 'youtube', url: 'https://youtu.be/dQw4w9WgXcQ' },
      { _type: 'tweet', url: 'https://twitter.com/n8watkins/status/123', caption: 'A post' },
      { _type: 'tweet', url: 'https://x.com/n8watkins/status/456', variant: 'comment' },
    ])
    expect(out).toContain('[The video](https://www.youtube.com/watch?v=dQw4w9WgXcQ)')
    expect(out).toContain('<https://www.youtube.com/watch?v=dQw4w9WgXcQ>')
    expect(out).toContain('[A post](https://x.com/n8watkins/status/123)')
    expect(out).toContain('<https://x.com/n8watkins/status/456>')
  })

  it('skips unusable links, the intro anchor and unknown blocks without throwing', () => {
    const out = md([
      { _type: 'youtube', url: 'not a url' },
      { _type: 'tweet', url: 'https://example.com/x' },
      { _type: 'introAnchor', id: 'introduction' },
      { _type: 'somethingNew', foo: 1 },
      null,
      'string',
      42,
      { _type: 'block', children: 'broken' },
      para('Kept'),
    ])
    expect(out.endsWith('\n\nKept\n')).toBe(true)
    expect(out).not.toContain('not a url')
  })
})

describe('share links', () => {
  it('builds the LinkedIn, email and Markdown addresses', () => {
    expect(linkedInShareUrl(URL_)).toBe('https://www.linkedin.com/sharing/share-offsite/?url=https%3A%2F%2Fn8builds.dev%2Fblog%2Fhello')
    expect(emailShareUrl('A & B', URL_)).toBe(`mailto:?subject=A%20%26%20B&body=${encodeURIComponent(`A & B\n${URL_}`)}`)
    expect(markdownPath(URL_)).toBe('/blog/hello/markdown')
  })
})
