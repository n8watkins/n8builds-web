import { describe, expect, it } from 'vitest'
import { buildContents, buildToc, headingText, introductionId, slugifyHeading, withHeadingIds, withIntroAnchor } from '@/lib/blog-toc'

const block = (style: string, text: string, key = text) => ({
  _type: 'block',
  _key: key,
  style,
  children: [{ _type: 'span', text }],
})

describe('slugifyHeading', () => {
  it('makes a lowercase, hyphenated, ASCII id', () => {
    expect(slugifyHeading('Why Artifacts Win')).toBe('why-artifacts-win')
    expect(slugifyHeading("N8's Notions: a start?")).toBe('n8s-notions-a-start')
    expect(slugifyHeading('Café déjà vu')).toBe('cafe-deja-vu')
  })

  it('never returns an empty id', () => {
    expect(slugifyHeading('!!!')).toBe('section')
    expect(slugifyHeading('')).toBe('section')
  })
})

describe('buildToc', () => {
  it('lists h2 and h3 in order (h1 counts as h2) and skips other blocks', () => {
    const toc = buildToc([
      block('normal', 'Intro'),
      block('h2', 'First'),
      block('h3', 'Detail'),
      block('h4', 'Too deep'),
      block('h1', 'Big'),
      { _type: 'image', url: 'x' },
    ])
    expect(toc).toEqual([
      { id: 'first', text: 'First', level: 2 },
      { id: 'detail', text: 'Detail', level: 3 },
      { id: 'big', text: 'Big', level: 2 },
    ])
  })

  it('de-duplicates repeated headings and avoids ids the page already uses', () => {
    const toc = buildToc([block('h2', 'Notes', 'a'), block('h2', 'Notes', 'b'), block('h3', 'Notes', 'c'), block('h2', 'Main content', 'd')])
    expect(toc.map((t) => t.id)).toEqual(['notes', 'notes-2', 'notes-3', 'main-content-2'])
  })

  it('skips empty headings and joins spans', () => {
    const split = { _type: 'block', style: 'h2', children: [{ text: 'Two ' }, { text: ' parts' }] }
    expect(headingText(split)).toBe('Two parts')
    expect(buildToc([block('h2', '   '), split])).toEqual([{ id: 'two-parts', text: 'Two parts', level: 2 }])
  })

  it('returns nothing for a body without headings, or no body', () => {
    expect(buildToc([block('normal', 'Just text')])).toEqual([])
    expect(buildToc(undefined)).toEqual([])
    expect(buildToc(null)).toEqual([])
  })
})

describe('withHeadingIds', () => {
  it('gives each heading the id the table of contents lists, and leaves the rest alone', () => {
    const body = [block('normal', 'Intro'), block('h2', 'Same', 'a'), block('h3', 'Same', 'b'), block('h2', '', 'c')]
    const out = withHeadingIds(body) as { headingId?: string }[]
    expect(out.map((b) => b.headingId)).toEqual([undefined, 'same', 'same-2', undefined])
    expect(out[0]).toBe(body[0])
    expect(buildToc(body).map((t) => t.id)).toEqual(['same', 'same-2'])
  })
})

describe('buildContents', () => {
  const body = [block('normal', 'Opening'), block('h2', 'First'), block('h3', 'Detail'), block('h2', 'Second')]

  it('starts with TL;DR (top of page) and Introduction when the post has a TL;DR', () => {
    expect(buildContents(body, { tldr: true })).toEqual([
      { id: 'tldr', text: 'TL;DR', level: 2, kind: 'top' },
      { id: 'introduction', text: 'Introduction', level: 2, kind: 'intro' },
      { id: 'first', text: 'First', level: 2 },
      { id: 'detail', text: 'Detail', level: 3 },
      { id: 'second', text: 'Second', level: 2 },
    ])
  })

  it('has no TL;DR entry without a TL;DR, but still an Introduction', () => {
    expect(buildContents(body).map((i) => i.text)).toEqual(['Introduction', 'First', 'Detail', 'Second'])
    expect(buildContents(body, { tldr: false })[0].kind).toBe('intro')
  })

  it('has no Introduction when the body opens with a heading', () => {
    const items = buildContents([block('h2', 'First'), block('normal', 'x'), block('h2', 'Second')], { tldr: true })
    expect(items.map((i) => i.text)).toEqual(['TL;DR', 'First', 'Second'])
  })

  it('needs two headings for a list, TL;DR or not', () => {
    expect(buildContents([block('normal', 'a'), block('h2', 'Only')], { tldr: true })).toEqual([])
    expect(buildContents(null, { tldr: true })).toEqual([])
  })

  it('never reuses an id a heading already has', () => {
    const clash = [block('normal', 'a'), block('h2', 'Introduction'), block('h2', 'TL;DR')]
    const items = buildContents(clash, { tldr: true })
    expect(introductionId(clash)).toBe('introduction-2')
    expect(items.map((i) => i.id)).toEqual(['tldr', 'introduction-2', 'introduction', 'tl-dr'])
    expect(new Set(items.map((i) => i.id)).size).toBe(items.length)
  })
})

describe('withIntroAnchor', () => {
  it('puts the anchor the Introduction entry points at in front of the first block', () => {
    const body = [block('normal', 'a'), block('h2', 'One'), block('h2', 'Two')]
    const out = withIntroAnchor(body)
    expect(out[0]).toEqual({ _type: 'introAnchor', _key: 'introduction', id: 'introduction' })
    expect(out.slice(1)).toEqual(body)
    expect(buildContents(body)[0].id).toBe((out[0] as { id: string }).id)
  })

  it('leaves a body that opens with a heading, or an empty body, alone', () => {
    const body = [block('h2', 'One'), block('h2', 'Two')]
    expect(withIntroAnchor(body)).toEqual(body)
    expect(withIntroAnchor([])).toEqual([])
  })
})
