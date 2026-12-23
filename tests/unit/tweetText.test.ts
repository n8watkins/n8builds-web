import { describe, expect, it } from 'vitest'
import { formatPostDate, formatShortDate } from '@/lib/tweet-text'

describe('formats', () => {
  it('formats the date without a clock time', () => {
    expect(formatPostDate('2026-11-25')).toBe('Nov 25, 2026')
    expect(formatPostDate('nope')).toBe('')
  })
  it('formats a short date, with the year only when it is not this year', () => {
    const now = new Date('2026-11-30T00:00:00Z')
    expect(formatShortDate('2026-11-24', now)).toBe('Nov 24')
    expect(formatShortDate('2025-11-24', now)).toBe('Nov 24, 2025')
  })
})
