import { test, expect, type Locator, type Page } from '@playwright/test'

/**
 * The homepage's section links (components/sections/HomeSidebar.tsx): from 1280px a sidebar in the
 * left gutter (labels always open from 1536px, on hover or focus below that), and under 1280px a
 * "Sections" button that opens the same list as a sheet. The Lab's and the Loadout's parts show
 * under their rows.
 */

test.use({ contextOptions: { reducedMotion: 'reduce' } })

const SECTIONS = ['now', 'updates', 'build-log', 'lab', 'games', 'notions', 'people', 'loadout-band', 'contact']
/** The owner's order (2026-12-13): the AI kit first, the dev setup as the round-off. */
const LOADOUT_PARTS = ['ai-kit', 'default-stack', 'tools-i-built', 'my-setup']
/** A section's link: Contact opens the contact panel (2026-12-16), the rest jump on the page. */
const sectionLink = (id: string) => (id === 'contact' ? 'a[href="/#contact"]' : `a[href="#${id}"]`)

const sidebar = (page: Page) => page.getByTestId('home-sidebar')

async function openHome(page: Page) {
  await page.goto('/')
  await expect(sidebar(page)).toHaveAttribute('data-ready', '', { timeout: 20_000 })
}

/** Puts a section's or part's top just under the navbar, so it is the current one. */
const scrollToId = (page: Page, id: string) =>
  page.evaluate((id) => window.scrollTo({ top: document.getElementById(id)!.getBoundingClientRect().top + window.scrollY - 100, behavior: 'instant' }), id)

/** The Loadout's part is lit, with its own wire, the wire's fill and the light all at its chip's center. */
async function expectLitOnWire(list: Locator, id: string) {
  const link = list.locator(`a[href="#${id}"]`)
  await expect(link, id).toHaveAttribute('aria-current', 'location')
  // The section's row and its part.
  await expect(list.locator('a[aria-current="location"]')).toHaveCount(2)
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
}

const loadoutParts = (list: Locator) =>
  list.locator('a[href="#loadout-band"] + div a').evaluateAll((els) => els.map((el) => el.getAttribute('href')))

test.describe('on a wide desktop', () => {
  test.beforeEach(async ({ page, isMobile }) => {
    test.skip(isMobile, 'the sidebar is for desktop widths')
    await page.setViewportSize({ width: 1920, height: 1000 })
  })

  test('lists the sections, and clicking one scrolls to it and marks it current', { tag: '@smoke' }, async ({ page }) => {
    await openHome(page)
    // Shown from the first paint, over the hero too, and the only list of sections.
    await expect(sidebar(page)).toBeVisible()
    await expect(page.locator('nav[aria-label="Page sections"]')).toHaveCount(1)
    for (const id of SECTIONS) await expect(sidebar(page).locator(sectionLink(id)), id).toHaveCount(1)

    await sidebar(page).getByRole('link', { name: 'People I follow' }).click()
    await expect(page).toHaveURL(/#people$/)
    await expect.poll(() => page.locator('#people').evaluate((el) => Math.round(el.getBoundingClientRect().top)), { timeout: 10_000 }).toBeLessThan(200)
    await expect(sidebar(page).locator('a[aria-current="location"]')).toHaveAttribute('href', '#people')
  })

  test('the games row counts the games shown in the games section', async ({ page }) => {
    await openHome(page)
    const shown = await page.locator('#games [data-game-chip]').count()
    expect(shown).toBeGreaterThan(0)
    await expect(sidebar(page).locator('a[href="#games"]')).toHaveText(`n8games${shown}`)
  })

  test('the current row follows the scroll, and the Lab opens its parts, indented under its row', async ({ page }) => {
    await openHome(page)
    await scrollToId(page, 'featured')
    // The section's row and its part are both marked.
    await expect(sidebar(page).locator('a[href="#lab"]')).toHaveAttribute('aria-current', 'location')
    await expect(sidebar(page).locator('a[href="#featured"]')).toHaveAttribute('aria-current', 'location')
    const [lab, part] = await Promise.all([
      sidebar(page).locator('a[href="#lab"]').locator('span').nth(1).boundingBox(),
      sidebar(page).locator('a[href="#featured"]').locator('span').nth(1).boundingBox(),
    ])
    expect(part!.x, "the part's label sits to the right of the section's").toBeGreaterThan(lab!.x + 4)
  })

  test("the Loadout's parts, in the page's order, are each lit on their wire, and What I've built jumps to the apps", async ({ page }) => {
    await openHome(page)
    const nav = sidebar(page)
    expect(await loadoutParts(nav)).toEqual(LOADOUT_PARTS.map((id) => `#${id}`))
    for (const id of LOADOUT_PARTS) {
      await scrollToId(page, id)
      await expectLitOnWire(nav, id)
    }
    await nav.getByRole('link', { name: "What I've built" }).click()
    await expect(page).toHaveURL(/#tools-i-built$/)
    const navbar = (await page.getByRole('navigation', { name: 'Primary' }).boundingBox())!
    const heading = page.locator('#tools-i-built-title')
    await expect(heading).toBeInViewport()
    expect((await heading.boundingBox())!.y, 'clear of the navbar').toBeGreaterThanOrEqual(navbar.y + navbar.height)
  })
})

test('on a laptop it is icons that open over the page on hover', async ({ page, isMobile }) => {
  test.skip(isMobile, 'the sidebar is for desktop widths')
  await page.setViewportSize({ width: 1366, height: 768 })
  await openHome(page)
  const nav = sidebar(page)
  const closed = (await nav.boundingBox())!
  expect(closed.x, 'on the screen').toBeGreaterThanOrEqual(0)
  const content = (await page.locator('#now h2').first().boundingBox())!
  expect(closed.x + closed.width, 'closed, it is clear of the page').toBeLessThanOrEqual(content.x)
  await nav.getByRole('link', { name: 'Build log' }).hover()
  await expect.poll(async () => (await nav.boundingBox())!.width).toBeGreaterThan(130)
  // Opening it never moves the rows.
  expect((await nav.boundingBox())!.y).toBe(closed.y)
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
    await expect(sidebar(page)).toBeHidden()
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
    for (const id of LOADOUT_PARTS) {
      await scrollToId(page, id)
      await page.getByTestId('home-sidebar-button').click()
      const sheet = page.getByRole('dialog', { name: 'Page sections' })
      expect(await loadoutParts(sheet)).toEqual(LOADOUT_PARTS.map((p) => `#${p}`))
      await expectLitOnWire(sheet, id)
      await page.keyboard.press('Escape')
    }
  })
})
