import { existsSync, statSync } from 'node:fs'
import sharp from 'sharp'
import { describe, expect, it } from 'vitest'
import { MAX_SHOWN, newestUpdates, updates, type SiteUpdate } from '@/data/updates'

const at = (slug: string, date: string) => ({ ...updates[0], slug, date }) as SiteUpdate

describe('Recent updates (data/updates.ts)', () => {
  it('shows the newest first, keeps the written order within a day, and lets the oldest go', () => {
    const list = [at('old', '2026-11-02'), at('a', '2026-12-25'), at('b', '2026-12-25'), at('newest', '2027-01-03')]
    expect(newestUpdates(list, 3).map((u) => u.slug)).toEqual(['newest', 'a', 'b'])
    // The list itself keeps its order.
    expect(list[0].slug).toBe('old')
    expect(newestUpdates().length).toBeLessThanOrEqual(MAX_SHOWN)
  })

  it('has one entry per thing, each with a real date and a link that is safe to open', () => {
    expect(new Set(updates.map((u) => u.slug)).size).toBe(updates.length)
    for (const u of updates) {
      expect(new Date(`${u.date}T00:00:00Z`).toISOString().slice(0, 10), u.slug).toBe(u.date)
      expect(u.href, u.slug).toMatch(/^(\/[a-z]|https:\/\/)/)
      expect(`${u.title} ${u.line} ${u.action} ${u.clip ?? u.alt}`, u.slug).not.toContain('\u2014')
    }
  })

  it('has each picture at the size the cards are drawn for, and every file of each clip', async () => {
    for (const u of updates) {
      const file = u.clip === undefined ? `public${u.image}` : `media/updates/${u.slug}.webp`
      expect(existsSync(file), file).toBe(true)
      const { width, height } = await sharp(file).metadata()
      expect([width, height], file).toEqual([960, 600])
      if (!u.clip) continue
      for (const clip of ['.webm', '.mp4', '-phone.mp4']) {
        const path = `media/updates/${u.slug}${clip}`
        expect(existsSync(path), path).toBe(true)
        // Three play in one section, so none may be heavy.
        expect(statSync(path).size, path).toBeLessThan(1.5 * 1024 * 1024)
      }
    }
  })
})
