import { describe, expect, it } from 'vitest'
import { ALL_SOCIALS, SOCIALS, isExternal, shownSocials } from '@/data/socials'
import { STREAMING_SHOWN } from '@/lib/streaming'

describe('the socials list (data/socials.ts)', () => {
  it('keeps the owner\'s order: GitHub, LinkedIn, Email, X, Twitch, YouTube, Ko-fi', () => {
    expect(ALL_SOCIALS.map((s) => s.label)).toEqual([
      'GitHub',
      'LinkedIn',
      'Email',
      'X (Twitter)',
      'Twitch',
      'YouTube',
      'Ko-fi',
    ])
  })

  it('shows only the enabled links, in the same order', () => {
    expect(SOCIALS).toEqual(shownSocials(ALL_SOCIALS, STREAMING_SHOWN))
    expect(shownSocials(ALL_SOCIALS, true)).toEqual(ALL_SOCIALS.filter((s) => s.enabled))
  })

  it('shows an enabled streaming link only while streaming is shown', () => {
    const on = ALL_SOCIALS.map((s) => ({ ...s, enabled: true }))
    expect(shownSocials(on, true).map((s) => s.label)).toEqual(ALL_SOCIALS.map((s) => s.label))
    expect(shownSocials(on, false).map((s) => s.label)).toEqual(['GitHub', 'LinkedIn', 'Email', 'X (Twitter)', 'Ko-fi'])
  })

  it('shows no streaming link today', () => {
    const shown = SOCIALS.map((s) => s.label)
    expect(shown).not.toContain('Twitch')
    expect(shown).not.toContain('YouTube')
    expect(shown).toEqual(['GitHub', 'LinkedIn', 'Email', 'X (Twitter)', 'Ko-fi'])
  })

  it('has unique labels and only https or the public mailto links', () => {
    expect(new Set(ALL_SOCIALS.map((s) => s.label)).size).toBe(ALL_SOCIALS.length)
    for (const s of ALL_SOCIALS) {
      expect(s.href === 'mailto:contact@n8builds.dev' || s.href.startsWith('https://'), s.label).toBe(true)
      expect(isExternal(s.href)).toBe(s.href.startsWith('http'))
    }
  })
})
