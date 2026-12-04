import { describe, expect, it } from 'vitest'
import { SOURCE_COLORS, sourceForHref, type SourceId } from '@/lib/source-icons'

describe('sourceForHref', () => {
  it.each([
    ['https://github.com/n8watkins/n8builds-web', 'github'],
    ['https://gist.github.com/x/1', 'github'],
    ['https://x.com/n8watkins/status/1', 'x'],
    ['https://twitter.com/n8watkins', 'x'],
    ['https://www.anthropic.com/news/claude', 'anthropic'],
    ['https://claude.com/product', 'claude'],
    ['https://claude.ai/new', 'claude'],
    ['https://support.claude.com/en/articles/1', 'claude'],
    ['https://claude.dev/blog/some-post/', 'claude'],
    ['https://github.blog/news-insights/octoverse/', 'github'],
    ['https://n8builds.dev/builds', 'n8'],
    ['https://portfolio.n8builds.dev', 'n8'],
    ['/blog/some-post', 'n8'],
    ['/', 'n8'],
    ['https://www.youtube.com/watch?v=abc', 'youtube'],
    ['https://youtu.be/abc', 'youtube'],
    ['https://tauri.app/start/', 'tauri'],
    ['https://slint.dev/docs', 'slint'],
    ['https://www.rust-lang.org/', 'rust'],
  ] as const)('%s -> %s', (href, id) => {
    expect(sourceForHref(href)).toBe(id)
  })

  it.each([
    'https://example.com/github.com',
    'https://notgithub.com/a',
    'https://github.com.evil.example/a',
    'https://evil-x.com',
    '//cdn.example.com/a.png',
    '#section',
    'mailto:contact@n8builds.dev',
    'tel:+15551234567',
    '',
    'not a url',
  ])('no icon for %s', (href) => {
    expect(sourceForHref(href)).toBeNull()
  })

  it('no icon without an href', () => {
    expect(sourceForHref(undefined)).toBeNull()
    expect(sourceForHref(null)).toBeNull()
  })
})

describe('SOURCE_COLORS', () => {
  const luminance = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((i) => {
      const c = parseInt(hex.slice(i, i + 2), 16) / 255
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
    })
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
  }
  const bg = luminance('#050812')

  it.each(Object.entries(SOURCE_COLORS).filter(([id]) => id !== 'n8') as [SourceId, string][])(
    '%s icon has 3:1 contrast on the page',
    (_id, color) => {
      expect((luminance(color) + 0.05) / (bg + 0.05)).toBeGreaterThanOrEqual(3)
    },
  )
})
