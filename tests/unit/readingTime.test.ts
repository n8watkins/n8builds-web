import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import PostCard from '@/components/blog/PostCard'
import { countWords, postReadingMinutes, readingMinutes } from '@/lib/readingTime'
import type { Post } from '@/lib/sanity'

const block = (text: string, style = 'normal') => ({ _type: 'block', style, children: [{ _type: 'span', text }] })
const words = (n: number) => Array.from({ length: n }, () => 'word').join(' ')

describe('countWords', () => {
  it('counts text blocks across spans and ignores other block types', () => {
    const body = [
      block('one two three'),
      { _type: 'block', children: [{ _type: 'span', text: 'four ' }, { _type: 'span', text: 'five' }] },
      { _type: 'image', url: 'x', alt: 'many many many words here' },
      { _type: 'youtube', url: 'https://youtu.be/abc' },
      { _type: 'tweet', url: 'https://x.com/a/status/1', caption: 'a long caption here' },
    ]
    expect(countWords(body)).toBe(5)
  })

  it('is zero for an empty, missing or malformed body', () => {
    expect(countWords([])).toBe(0)
    expect(countWords(undefined)).toBe(0)
    expect(countWords(null)).toBe(0)
    expect(countWords([{ _type: 'block' }, { _type: 'block', children: [{}] }])).toBe(0)
  })
})

describe('readingMinutes', () => {
  it('is at least 1 minute', () => {
    expect(readingMinutes(0)).toBe(1)
    expect(readingMinutes(10)).toBe(1)
    expect(readingMinutes(undefined)).toBe(1)
  })

  it('reads 225 words a minute, rounded to the nearest minute', () => {
    expect(readingMinutes(225)).toBe(1)
    expect(readingMinutes(337)).toBe(1)
    expect(readingMinutes(338)).toBe(2)
    expect(readingMinutes(225 * 6)).toBe(6)
  })
})

describe('postReadingMinutes', () => {
  it('prefers the body, falls back to the GROQ word count, else null', () => {
    expect(postReadingMinutes({ body: [block(words(450))], words: 5 })).toBe(2)
    expect(postReadingMinutes({ words: 1350 })).toBe(6)
    expect(postReadingMinutes({})).toBeNull()
    expect(postReadingMinutes({ words: null })).toBeNull()
  })
})

describe('PostCard', () => {
  const post = {
    _id: '1',
    _updatedAt: '2026-11-01T00:00:00Z',
    title: 'A note',
    slug: { current: 'a-note' },
    publishedAt: '2026-11-01T00:00:00Z',
    words: 1350,
  } as Post

  it('shows the reading time beside the date', () => {
    const html = renderToStaticMarkup(createElement(PostCard, { post }))
    expect(html).toContain('Nov 1, 2026')
    expect(html).toContain('6 min read')
  })

  it('shows nothing when the word count is unknown', () => {
    const html = renderToStaticMarkup(createElement(PostCard, { post: { ...post, words: undefined } }))
    expect(html).not.toContain('min read')
  })
})
