import { test, expect, type Page } from '@playwright/test'
import { setPageWidth } from './page-width'

/**
 * The homepage's section links (components/sections/HomeSidebar.tsx): from 1280px a centered row
 * under the navbar (HomeSectionRow.tsx; owner, 2026-12-22), and below that a "Sections" button that
 * opens the list as a sheet, with the Lab's and the Loadout's parts under their rows.
 */

test.use({ contextOptions: { reducedMotion: 'reduce' } })

const SECTIONS = ['now', 'build-log', 'lab', 'games', 'notions', 'people', 'loadout-band', 'contact']
/** A section's link: Contact opens the contact panel (2026-12-16), the rest jump on the page. */
const sectionLink = (id: string) => (id === 'contact' ? 'a[href="/#contact"]' : `a[href="#${id}"]`)

const row = (page: Page) => page.locator('[data-section-row]')

async function openHome(page: Page) {
  await page.goto('/')
  await expect(row(page)).toHaveAttribute('data-ready', '', { timeout: 20_000 })
}

for (const width of [1280, 1536, 1920, 2490]) {
  test(`${width}px: the row is centered under the navbar once the hero has gone by, and jumps land below it`, { tag: width === 1536 ? ['@smoke'] : [] }, async ({ page, isMobile }) => {
    test.skip(isMobile, 'the row is for desktop widths')
    await openHome(page)
    await setPageWidth(page, width, 800)
    await expect(row(page)).toHaveCSS('opacity', '0')
    await expect(row(page)).toHaveAttribute('inert')
    for (const id of SECTIONS) await expect(row(page).locator(sectionLink(id)), id).toHaveCount(1)

    await page.evaluate(() => document.getElementById('now')!.scrollIntoView())
    await expect(row(page)).toHaveCSS('opacity', '1')
    const list = (await row(page).locator('ul').boundingBox())!
    // Against the navbar, fixed like the row: phone Safari lays both over the room the page keeps for a scrollbar.
    const navbar = (await page.locator('nav.fixed.top-0').boundingBox())!
    expect(Math.abs(list.x + list.width / 2 - (navbar.x + navbar.width / 2)), 'centered').toBeLessThanOrEqual(1)
    expect(list.x, 'fits').toBeGreaterThanOrEqual(16)

    for (const [name, id] of [
      ['Build log', 'build-log'],
      ['The Lab', 'lab'],
      ['n8games', 'games'],
      ['People I follow', 'people'],
      ['Loadout', 'loadout-band'],
    ]) {
      const link = row(page).getByRole('link', { name })
      await link.click()
      await expect(link, name).toHaveAttribute('aria-current', 'location')
      await expect(page).toHaveURL(new RegExp(`#${id}$`))
      const box = (await row(page).boundingBox())!
      const top = (await page.locator(`#${id}`).boundingBox())!.y
      expect(top, `${name} starts at or below the row`).toBeGreaterThanOrEqual(box.y + box.height - 1)
      expect(top, `${name} starts near the row`).toBeLessThanOrEqual(box.y + box.height + 40)
    }

    await row(page).getByRole('link', { name: 'Contact' }).click()
    await expect(page.locator('#contact-panel')).toBeVisible()
  })
}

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
    await expect(row(page)).toBeHidden()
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

  test("the sheet opens the current section's parts, in the page's order, each lit on its wire", async ({ page }) => {
    await openHome(page)
    // The owner's order (2026-12-13): the AI kit first, the dev setup as the round-off.
    const parts = ['ai-kit', 'default-stack', 'tools-i-built', 'my-setup']
    for (const id of parts) {
      await page.evaluate((id) => window.scrollTo({ top: document.getElementById(id)!.getBoundingClientRect().top + window.scrollY - 100, behavior: 'instant' }), id)
      await page.getByTestId('home-sidebar-button').click()
      const sheet = page.getByRole('dialog', { name: 'Page sections' })
      expect(await sheet.locator('a[href="#loadout-band"] + div a').evaluateAll((els) => els.map((el) => el.getAttribute('href')))).toEqual(parts.map((p) => `#${p}`))
      const link = sheet.locator(`a[href="#${id}"]`)
      await expect(link, id).toHaveAttribute('aria-current', 'location')
      await expect(sheet.locator('a[aria-current="location"]')).toHaveCount(2)
      // The parts' own wire, its fill and the light at the fill's end, against the lit chip.
      const at = await link.evaluate((a) => {
        const wire = a.closest('ul')!.querySelector(':scope > span > span:nth-child(3)')!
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
      await page.keyboard.press('Escape')
    }
  })
})
