import { expect, test, type Page } from '@playwright/test'

// The tighter phone home page (owner, 2026-12-16): unlisted, the home page's sections, no sideways scroll on a phone.
// Round 2 (owner, 2026-12-17): nothing in a section clipped past the screen's edge (the Tech for Pros card was),
// and the Chrome extensions' and upcoming builds' subtitles shown in full.

const PHONES = [
  { width: 360, height: 740 },
  { width: 390, height: 844 },
]

/** Scroll through, so every reveal and lazy block is laid out as a visitor would see it. */
async function scrollThrough(page: Page) {
  const height = await page.evaluate(() => document.documentElement.scrollHeight)
  for (let y = 0; y < height; y += 700) await page.evaluate((top) => window.scrollTo(0, top), y)
  await page.evaluate(() => window.scrollTo(0, 0))
}

test.describe('tight preview', () => {
  test('is unlisted, has every home section and no sideways scroll at 360px', async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.setViewportSize({ width: 360, height: 740 })
    await page.goto('/preview/tight')
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
    await expect(page.locator('main[data-tight]')).toHaveCount(1)
    for (const id of ['home', 'build-log', 'lab', 'notions', 'people', 'loadout']) {
      await expect(page.locator(`main #${id}`)).toHaveCount(1)
    }
    await scrollThrough(page)
    // Nothing wider than the window (scrollWidth can read a scrollbar's width under it on desktop Chrome).
    const [scrollWidth, windowWidth] = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth])
    expect(scrollWidth).toBeLessThanOrEqual(windowWidth)
    expect(errors).toEqual([])
  })

  for (const phone of PHONES) {
    test(`nothing in a section is clipped past the screen at ${phone.width}px`, async ({ page }) => {
      await page.setViewportSize(phone)
      await page.goto('/preview/tight')
      await scrollThrough(page)
      const clipped = await page.evaluate(() => {
        const width = window.innerWidth
        // Inside a sideways rail (a scroller), cards past the edge are meant to be swiped to, not clipped.
        const inScroller = (el: Element) => {
          for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
            const s = getComputedStyle(p)
            if (s.overflowX === 'auto' || s.overflowX === 'scroll') return true
          }
          return false
        }
        const shown = (el: Element) => {
          const s = getComputedStyle(el)
          return s.display !== 'none' && s.visibility !== 'hidden' && !el.closest('[aria-hidden="true"], [inert], .sr-only')
        }
        const bad: string[] = []
        // Every visible piece of text and every control in the page's sections.
        const sections = document.querySelectorAll('main section, main #lab, main #games')
        const seen = new Set<Element>()
        for (const section of sections) {
          for (const el of section.querySelectorAll('a, button, input, h2, h3, h4, p, li > span')) {
            if (seen.has(el) || !shown(el) || inScroller(el)) continue
            seen.add(el)
            const r = el.getBoundingClientRect()
            if (r.width === 0 || r.height === 0) continue
            // Cut by an edge: partly on screen, partly past it (a marquee's or carousel's items wholly
            // off screen are waiting their turn, not clipped).
            if ((r.left < -1 && r.right > 0) || (r.left < width && r.right > width + 1)) {
              bad.push(`${el.tagName.toLowerCase()} "${(el.textContent || '').trim().slice(0, 40)}" ${Math.round(r.left)}..${Math.round(r.right)}`)
            }
          }
        }
        return bad
      })
      expect(clipped).toEqual([])
    })
  }

  test('the Chrome extensions and upcoming builds show their subtitles in full', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 })
    await page.goto('/preview/tight')
    const subtitles = page.locator('[data-ext-short], [data-upcoming-subtitle]')
    await expect(page.locator('[data-ext-short]')).toHaveText(['Read any page aloud', 'Local YouTube downloader', 'YouTube summaries'])
    await expect(page.locator('[data-upcoming-subtitle]').first()).toBeVisible()
    // The rows' longer words are not shown on the tight page.
    await expect(page.locator('[data-upcoming-short]').first()).toBeHidden()
    const cut = await subtitles.evaluateAll((els) =>
      els
        .filter((el) => el.scrollWidth > el.clientWidth + 1 || getComputedStyle(el).textOverflow === 'ellipsis')
        .map((el) => el.textContent),
    )
    expect(cut).toEqual([])
    // One line each.
    const lines = await subtitles.evaluateAll((els) =>
      els.map((el) => Math.round(el.getBoundingClientRect().height / parseFloat(getComputedStyle(el).lineHeight))),
    )
    expect(lines.every((n) => n === 1)).toBe(true)
  })

  test("the games card wears the n8games badge, and people's links are one line of marks", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/preview/tight')
    await expect(page.locator('#games [data-games-badge] img[alt="n8games"]')).toBeVisible()
    const card = page.locator('#kun-chen')
    const links = card.locator('[data-person-link]')
    await expect(links).toHaveCount(4)
    const tops = await links.evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().top)))
    expect(new Set(tops).size).toBe(1)
    // Icon only, still named for a screen reader.
    await expect(card.getByRole('link', { name: /YouTube @kunchenguid/ })).toBeVisible()
    // Every link button the same size, Nick Saraev's YouTube included.
    const sizes = await page
      .locator('#people [data-person-link]')
      .evaluateAll((els) => els.map((el) => `${Math.round(el.getBoundingClientRect().width)}x${Math.round(el.getBoundingClientRect().height)}`))
    expect(new Set(sizes).size).toBe(1)
    // The Pull Request Post's card, small: no long paragraph or live page window.
    await expect(page.locator('[data-pr-post-window]')).toBeHidden()
  })

  test('the live home page keeps its badge-less games card and its long subtitles', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/')
    await expect(page.locator('#games [data-games-badge]')).toBeHidden()
    await expect(page.locator('[data-upcoming-subtitle]').first()).toBeHidden()
    await expect(page.locator('[data-pr-post-window]')).toBeVisible()
  })
})
