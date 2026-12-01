import { describe, expect, it } from 'vitest'
import { buildToc, headingText, slugifyHeading, withHeadingIds } from '@/lib/blog-toc'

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
