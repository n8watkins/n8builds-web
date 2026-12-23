import { test, expect, type Page } from '@playwright/test'

/**
 * The homepage's sidebar (components/sections/HomeSidebar.tsx): a list of the
 * page's sections, with the Lab's and the Loadout's parts under their rows.
 * From 1280px it is a rail in the left gutter (labels open from 1536px); below
 * that a "Sections" button opens the same list as a sheet.
 */

test.use({ contextOptions: { reducedMotion: 'reduce' } })

const SECTIONS = ['now', 'build-log', 'lab', 'games', 'notions', 'people', 'loadout-band', 'contact']
/** A section's link: Contact opens the contact panel (2026-12-16), the rest jump on the page. */
const sectionLink = (id: string) => (id === 'contact' ? 'a[href="/#contact"]' : `a[href="#${id}"]`)

const sidebar = (page: Page) => page.getByTestId('home-sidebar')

async function openHome(page: Page) {
  await page.goto('/')
  await expect(sidebar(page)).toHaveAttribute('data-ready', '', { timeout: 20_000 })
}

test.describe('on a wide desktop', () => {
  test.beforeEach(async ({ page, isMobile }) => {
    test.skip(isMobile, 'the gutter rail is for desktop widths')
    await page.setViewportSize({ width: 1920, height: 1000 })
  })

  test('lists the sections, and clicking one scrolls to it and marks it current', { tag: '@smoke' }, async ({ page }) => {
    await openHome(page)
    // Shown from the first paint, over the hero too.
    await expect(sidebar(page)).toBeVisible()
    for (const id of SECTIONS) await expect(sidebar(page).locator(sectionLink(id)), id).toHaveCount(1)
    // The template offer left the Lab for the footer.
    await expect(sidebar(page).locator('a[href="#template"]')).toHaveCount(0)

    await sidebar(page).getByRole('link', { name: 'People I follow' }).click()
    await expect(page).toHaveURL(/#people$/)
    await expect.poll(() => page.locator('#people').evaluate((el) => Math.round(el.getBoundingClientRect().top)), { timeout: 10_000 }).toBeLessThan(200)
    await expect(sidebar(page).locator('a[aria-current="location"]')).toHaveAttribute('href', '#people')
  })

  test('the current row follows the scroll, and the Lab opens its parts, indented under its row', async ({ page }) => {
    await openHome(page)
    await page.locator('#featured').scrollIntoViewIfNeeded()
    await page.evaluate(() => window.scrollTo({ top: document.getElementById('featured')!.getBoundingClientRect().top + window.scrollY - 120, behavior: 'instant' }))
    // The section's row and its part are both marked.
    await expect(sidebar(page).locator('a[href="#lab"]')).toHaveAttribute('aria-current', 'location')
    await expect(sidebar(page).locator('a[href="#featured"]')).toHaveAttribute('aria-current', 'location')
    const [lab, part] = await Promise.all([
      sidebar(page).locator('a[href="#lab"]').locator('span').nth(1).boundingBox(),
      sidebar(page).locator('a[href="#featured"]').locator('span').nth(1).boundingBox(),
    ])
    // The part's label sits to the right of the section's.
    expect(part!.x).toBeGreaterThan(lab!.x + 4)

    await page.evaluate(() => window.scrollTo({ top: document.getElementById('loadout-band')!.getBoundingClientRect().top + window.scrollY - 120, behavior: 'instant' }))
    await expect(sidebar(page).locator('a[href="#loadout-band"]')).toHaveAttribute('aria-current', 'location')
    await expect(sidebar(page).locator('a[href="#my-setup"]')).toBeVisible()
  })

  test("the Loadout's parts, in the page's new order, each lit in turn with the wire through its chip's center", async ({ page }) => {
    await openHome(page)
    // The owner's order (2026-12-13): the AI kit first, the dev setup as the round-off.
    const parts = ['ai-kit', 'default-stack', 'tools-i-built', 'my-setup']
    const nav = sidebar(page)
    expect(await nav.locator('a[href="#loadout-band"] + div a').evaluateAll((els) => els.map((el) => el.getAttribute('href')))).toEqual(parts.map((id) => `#${id}`))
    for (const id of parts) {
      // The part's top just under the navbar: it is the current one.
      await page.evaluate((id) => window.scrollTo({ top: document.getElementById(id)!.getBoundingClientRect().top + window.scrollY - 100, behavior: 'instant' }), id)
      const link = nav.locator(`a[href="#${id}"]`)
      await expect(link, id).toHaveAttribute('aria-current', 'location')
      await expect(nav.locator('a[aria-current="location"]')).toHaveCount(2)
      // The parts' own wire, its fill and the light at the fill's end, against the lit chip.
      const at = await link.evaluate((a) => {
        const list = a.closest('ul')!
        const wire = list.querySelector(':scope > span > span:nth-child(3)')!
        const light = wire.children[1]
        const chip = a.querySelector(':scope > span:first-child > span')!
        const mid = (el: Element) => {
          const r = el.getBoundingClientRect()
          return { x: r.left + r.width / 2, y: r.top + r.height / 2 }
        }
        return { wire: mid(wire).x, light: mid(light), chip: mid(chip), fill: wire.children[0].getBoundingClientRect().bottom }
      })
      expect(Math.abs(at.wire - at.chip.x), `${id}: the wire runs through the chip`).toBeLessThanOrEqual(1)
      expect(Math.abs(at.light.x - at.chip.x), `${id}: the light sits on the wire`).toBeLessThanOrEqual(1)
      expect(Math.abs(at.light.y - at.chip.y), `${id}: the light sits at the chip's center`).toBeLessThanOrEqual(1)
      expect(Math.abs(at.fill - at.chip.y), `${id}: the fill ends at the chip's center`).toBeLessThanOrEqual(1)
    }
  })
})

test.describe('on a phone', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
  })

  test('the Sections button takes no focus while it is hidden at the top of the page', { tag: '@cross-browser' }, async ({ page }) => {
    await openHome(page)
    const button = page.getByTestId('home-sidebar-button')
    const takesFocus = () =>
      button.evaluate((el) => {
        el.focus()
        const took = document.activeElement === el
        el.blur()
        return took
      })
    expect(await takesFocus()).toBe(false)
    await page.locator('#now').scrollIntoViewIfNeeded()
    await expect.poll(takesFocus).toBe(true)
  })

  test('a Sections button opens the list as a sheet, jumps to a section and closes', async ({ page }) => {
    await openHome(page)
    const button = page.getByTestId('home-sidebar-button')
    await page.locator('#now').scrollIntoViewIfNeeded()
    await expect(button).toBeVisible()
    await button.click()
    const sheet = page.getByRole('dialog', { name: 'Page sections' })
    await expect(sheet).toBeVisible()
    for (const id of SECTIONS) await expect(sheet.locator(sectionLink(id)), id).toHaveCount(1)
    await sheet.getByRole('link', { name: 'Contact' }).click()
    await expect(sheet).toHaveCount(0)
    // Contact opens the contact panel over the page (2026-12-16).
    await expect(page).toHaveURL(/#contact$/)
    await expect(page.getByRole('dialog', { name: /Want to work together/ })).toBeVisible({ timeout: 15_000 })
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog', { name: /Want to work together/ })).toBeHidden()

    await button.click()
    await expect(sheet).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(sheet).toHaveCount(0)
  })
})
