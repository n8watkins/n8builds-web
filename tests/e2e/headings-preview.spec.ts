import { test, expect, type Page } from '@playwright/test'

/**
 * /preview/headings (owner, 2026-12-20): the live home page with the section headings on one shared size
 * and weight (the rule in components/ui/SectionMark.tsx: 36px bold on a phone, 48px from 640px).
 * "What I'm working on" and "Want to work together" take it. "The Lab" keeps its larger heading (a written
 * exception), and the games card's and the waitlist dialog's headings are not section openers, so they stay.
 * / must not change until the owner has looked.
 */

const SHARED = ["What I'm working on", "N8's Notions", 'People I follow', 'My Loadout', 'Want to work together']
const SIZES = [
  { width: 390, height: 844, px: '36px' },
  { width: 320, height: 568, px: '36px' },
  { width: 820, height: 1180, px: '48px' },
  { width: 1366, height: 800, px: '48px' },
]

async function style(page: Page, name: string) {
  const h = page.getByRole('heading', { level: 2, name: new RegExp(name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')) }).first()
  return h.evaluate((el) => {
    const s = getComputedStyle(el)
    const r = el.getBoundingClientRect()
    // To a tenth of a pixel: Firefox and WebKit report the 41.6px heading as 41.625px and 41.599998px.
    const size = `${Math.round(parseFloat(s.fontSize) * 10) / 10}px`
    return { size, weight: s.fontWeight, left: r.left, right: r.right, width: innerWidth }
  })
}

test.describe('the preview', () => {
  for (const { width, height, px } of SIZES) {
    test(`${width}px: the section headings share one size and weight, none overflows`, async ({ page }) => {
      await page.setViewportSize({ width, height })
      await page.goto('/preview/headings')
      for (const name of SHARED) {
        const s = await style(page, name)
        expect(s.size, name).toBe(px)
        expect(s.weight, name).toBe('700')
        expect(s.left, `${name} starts on screen`).toBeGreaterThanOrEqual(0)
        expect(s.right, `${name} ends on screen`).toBeLessThanOrEqual(s.width)
      }
      // The Lab keeps its larger heading.
      const lab = await style(page, 'The Lab')
      expect(parseFloat(lab.size)).toBeGreaterThan(parseFloat(px))
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
      expect(overflow).toBeLessThanOrEqual(0)
    })
  }

  test('the games card heading stays as on the live page', async ({ page }) => {
    await page.goto('/preview/headings')
    const games = await style(page, "Come play what I've been building")
    expect(games.weight).toBe('800')
  })
})

test.describe('the live home page is unchanged', () => {
  test('390px: the heading sizes and weights are today\'s', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/')
    const expected: [string, string, string][] = [
      ["What I'm working on", '32px', '800'],
      ["Come play what I've been building", '28px', '800'],
      ["N8's Notions", '36px', '700'],
      ['People I follow', '36px', '700'],
      ['My Loadout', '36px', '700'],
      ['Want to work together', '30px', '800'],
      ['The Lab', '48px', '700'],
    ]
    for (const [name, size, weight] of expected) {
      const s = await style(page, name)
      expect(`${name} ${s.size}/${s.weight}`).toBe(`${name} ${size}/${weight}`)
    }
  })

  test('1366px: the heading sizes and weights are today\'s', async ({ page }) => {
    await page.setViewportSize({ width: 1366, height: 800 })
    await page.goto('/')
    const expected: [string, string, string][] = [
      ["What I'm working on", '41.6px', '800'],
      ["N8's Notions", '48px', '700'],
      ['Want to work together', '36px', '800'],
      ['The Lab', '72px', '700'],
    ]
    for (const [name, size, weight] of expected) {
      const s = await style(page, name)
      expect(`${name} ${s.size}/${s.weight}`).toBe(`${name} ${size}/${weight}`)
    }
  })
})
