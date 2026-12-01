import { describe, expect, it } from 'vitest'
import { formatCount, formatDuration, formatPostDate, formatShortDate, tweetSegments } from '@/lib/tweet-text'

describe('tweetSegments', () => {
  it('keeps plain text whole', () => {
    expect(tweetSegments('hello', [0, 5], {})).toEqual([{ text: 'hello', link: false }])
  })

  it('counts indices in code points, so emoji do not shift links', () => {
    const text = '😀 hi @sama'
    expect(tweetSegments(text, [0, 10], { user_mentions: [{ indices: [5, 10] }] })).toEqual([
      { text: '😀 hi ', link: false },
      { text: '@sama', link: true },
    ])
  })

  it('shows a link as its display text and drops the quoted post link', () => {
    const text = 'see https://t.co/a https://t.co/q'
    const out = tweetSegments(
      text,
      [0, text.length],
      {
        urls: [
          { indices: [4, 18], display_url: 'example.com', expanded_url: 'https://example.com' },
          { indices: [19, 33], display_url: 'x.com/a/status/9', expanded_url: 'https://x.com/a/status/9' },
        ],
      },
      '9',
    )
    expect(out).toEqual([
      { text: 'see ', link: false },
      { text: 'example.com', link: true },
    ])
  })

  it('honors the display range (drops leading reply mentions and the trailing media link)', () => {
    expect(tweetSegments('@a @b text https://t.co/m', [6, 10], {})).toEqual([{ text: 'text', link: false }])
  })
})

describe('formats', () => {
  it('shortens counts', () => {
    expect([212, 1532, 4421, 72617, 2_100_000].map(formatCount)).toEqual(['212', '1.5K', '4.4K', '72K', '2.1M'])
  })
  it('formats the date without a clock time', () => {
    expect(formatPostDate('2026-11-25T08:33:16.000Z')).toBe('Nov 25, 2026')
    expect(formatPostDate('nope')).toBe('')
  })
  it('formats a short date, with the year only when it is not this year', () => {
    const now = new Date('2026-11-30T00:00:00Z')
    expect(formatShortDate('2026-11-24T19:47:54.000Z', now)).toBe('Nov 24')
    expect(formatShortDate('2025-11-24T19:47:54.000Z', now)).toBe('Nov 24, 2025')
  })
  it('formats durations', () => {
    expect([22000, 75000, 3725000].map(formatDuration)).toEqual(['0:22', '1:15', '1:02:05'])
  })
})
