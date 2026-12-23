import { expect, test, type Page } from '@playwright/test'
import { homeSettled } from './home-settled'

// The Loadout on the tighter phone page (/preview/tight), owner's notes of 2026-12-17: the AI kit
// in two rows with room for the dino to jump, its sound switch, Pulse and Traybay with "Try it out",
// and the dotfiles card's benefits as short points. The live home page keeps its own layout.

const KIT = '[data-dino-panel]'
const visibleRows = (page: Page) => page.locator(`${KIT} [data-marquee-row]`).filter({ visible: true })

const showKit = async (page: Page) => {
  await homeSettled(page)
  await placeKit(page)
}
const placeKit = (page: Page) =>
  expect
    .poll(
      () =>
        page.locator(KIT).evaluate((el) => {
          const box = el.getBoundingClientRect()
          if (box.top >= 72 && box.bottom <= innerHeight) return true
          el.scrollIntoView({ block: 'center', behavior: 'instant' })
          return false
        }),
      { timeout: 15_000 }
    )
    .toBe(true)

test.describe('tight Loadout at 390px', () => {
  test.use({ viewport: { width: 390, height: 844 } })

  test('the AI kit is two rows, and the dino is never cut off at the top', async ({ page }) => {
    // It comes in from a side and walks the top row (DinoTiming in DinoGame.tsx); dropping in
    // from above, it falls through the band on purpose.
    await page.addInitScript(() => {
      ;(window as unknown as { __n8DinoTiming?: object }).__n8DinoTiming = { firstLineAfter: 60_000, entries: ['left', 'right'], choices: ['turn'] }
    })
    await page.goto('/preview/tight')
    await showKit(page)
    await expect(visibleRows(page)).toHaveCount(2)
    // Every tool is still in it: the extra tools are spread over the two rows.
    await expect(page.locator(`${KIT} [data-kit-tight-row]`)).toHaveCount(2)

    const dino = page.locator('[data-dino]')
    await expect(dino).toHaveCount(1, { timeout: 15_000 })
    // The stage is clipped 4px under the scoreboards' band (10px down, 26px tall): the dino's
    // head stays under that line on every frame for a few seconds of walking and hopping.
    const tops = await page.evaluate(
      async ([panelSel]) => {
        const panel = document.querySelector(panelSel)!
        const out: number[] = []
        const top = () => {
          const el = document.querySelector('[data-dino]')
          return el ? el.getBoundingClientRect().top - panel.getBoundingClientRect().top : -Infinity
        }
        const frame = () => new Promise((r) => requestAnimationFrame(r))
        // Its first time in, it drops onto the top row from above (on purpose): from its landing on.
        const landBy = performance.now() + 10_000
        while (top() < 50 && performance.now() < landBy) await frame()
        const end = performance.now() + 5000
        while (performance.now() < end) {
          out.push(top())
          await frame()
        }
        return out
      },
      [KIT]
    )
    expect(tops.length).toBeGreaterThan(20)
    expect(Math.min(...tops)).toBeGreaterThanOrEqual(39)
  })

  test('the sound switch is off by default, says so, and clears the scoreboards', async ({ page }) => {
    await page.goto('/preview/tight')
    await showKit(page)
    const sound = page.getByRole('button', { name: 'Game sound' })
    await expect(sound).toBeEnabled({ timeout: 15_000 })
    await expect(sound).toHaveAttribute('aria-pressed', 'false')
    const [button, scores] = await Promise.all([sound.boundingBox(), page.locator('[data-dino-score]').boundingBox()])
    expect(button && scores).toBeTruthy()
    // Side by side in the band, never on top of each other.
    expect(scores!.x + scores!.width).toBeLessThanOrEqual(button!.x)
    await sound.click()
    await expect(sound).toHaveAttribute('aria-pressed', 'true')
    await sound.click()
    await expect(sound).toHaveAttribute('aria-pressed', 'false')
  })

  test('Pulse and Traybay say "Try it out" and link to their live demos', async ({ page }) => {
    await page.goto('/preview/tight')
    for (const slug of ['pulse', 'traybay']) {
      const tryIt = page.locator(`[data-try-it="${slug}"]`)
      await tryIt.scrollIntoViewIfNeeded()
      await expect(tryIt).toBeVisible()
      await expect(tryIt.getByRole('link', { name: /Try it out/ })).toHaveAttribute('href', `/builds/${slug}`)
      await expect(tryIt).toContainText('Preview before you download')
      // Each shows its own tour clip above its name (demo-kit's recording of the app's demo), not a still.
      const tour = page.locator(`[data-app-tour="${slug}"]`)
      await expect(tour).toBeVisible()
      await expect(page.locator(`[data-app-still="${slug}"]`)).toHaveCount(0)
      await expect(tour.locator('img[data-tour-poster]')).toHaveAttribute('src', new RegExp(`${slug}%2Ftour-poster\\.webp|${slug}/tour-poster\\.webp`))
      await expect(tour.locator('video')).toHaveAttribute('aria-label', new RegExp(`^A tour of ${slug === 'pulse' ? "Pulse's" : "Traybay's"} `))
    }
  })

  test("Pulse's and Traybay's tour files and posters are served", async ({ request }) => {
    for (const slug of ['pulse', 'traybay']) {
      for (const [file, type] of [
        ['tour.webm', 'video/webm'],
        ['tour.mp4', 'video/mp4'],
        ['tour-poster.webp', 'image/webp'],
      ]) {
        const response = await request.get(`/builds/${slug}/${file}`)
        expect(response.status(), `${slug}/${file}`).toBe(200)
        expect(response.headers()['content-type'], `${slug}/${file}`).toContain(type)
      }
    }
  })

  test('the dotfiles card lists its benefits as points, and the dev tool cards match its height', async ({ page }) => {
    await page.goto('/preview/tight')
    const points = page.locator('[data-tool-points]').filter({ visible: true })
    await points.first().scrollIntoViewIfNeeded()
    await expect(points).toHaveCount(1)
    await expect(points.locator('li')).toHaveCount(2)
    await expect(page.locator('[data-tool-parts]').filter({ visible: true })).toHaveCount(0)
    // The rail of dev tool cards that holds the dotfiles card.
    const heights = await points
      .first()
      .locator('xpath=ancestor::li[1]/parent::ul')
      .evaluate((rail) => [...rail.children].map((li) => Math.round(li.firstElementChild!.getBoundingClientRect().height)))
    expect(heights.length).toBeGreaterThan(1)
    expect(new Set(heights).size).toBe(1)
  })
})

test.describe('the live home page at 390px keeps its own Loadout', () => {
  test.use({ viewport: { width: 390, height: 844 } })

  test('three kit rows, no tight-only blocks', async ({ page }) => {
    await page.goto('/')
    await showKit(page)
    await expect(visibleRows(page)).toHaveCount(3)
    await expect(page.locator(`${KIT} [data-kit-tight-row]`)).toHaveCount(0)
    await expect(page.locator('[data-try-it]')).toHaveCount(0)
    await expect(page.locator('[data-tool-points]').filter({ visible: true })).toHaveCount(0)
  })
})
