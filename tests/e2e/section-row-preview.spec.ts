import { test, expect } from '@playwright/test'
import { setPageWidth } from './page-width'

/**
 * /preview/section-row (owner, 2026-12-21): the live home page with its section links as a centered row
 * under the navbar instead of the sidebar, from 1280px. / keeps the sidebar until the owner has looked.
 */

for (const width of [1280, 1536, 1920]) {
  test(`${width}px: the row is centered under the navbar once the hero has gone by, and jumps land below it`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/preview/section-row')
    await setPageWidth(page, width, 800)
    const row = page.locator('[data-section-row]')
    await expect(page.getByTestId('home-sidebar')).toHaveCount(0)
    await expect(row).toHaveCSS('opacity', '0')
    await expect(row).toHaveAttribute('inert')

    await page.evaluate(() => document.getElementById('now')!.scrollIntoView())
    await expect(row).toHaveCSS('opacity', '1')
    const list = (await row.locator('ul').boundingBox())!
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
      const link = row.getByRole('link', { name })
      await link.click()
      await expect(link, name).toHaveAttribute('aria-current', 'location')
      const bottom = (await row.boundingBox())!.y + (await row.boundingBox())!.height
      const top = (await page.locator(`#${id}`).boundingBox())!.y
      expect(top, `${name} starts at or below the row`).toBeGreaterThanOrEqual(bottom - 1)
      expect(top, `${name} starts near the row`).toBeLessThanOrEqual(bottom + 40)
    }

    await row.getByRole('link', { name: 'Contact' }).click()
    await expect(page.locator('#contact-panel')).toBeVisible()
  })
}

test('390px: no row, and the Sections button as on the live page', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/preview/section-row')
  // Again if the page was still laying itself out: WebKit drops a smooth scroll then, near the top.
  await expect(async () => {
    await page.evaluate(() => document.getElementById('lab')!.scrollIntoView())
    await expect(page.getByTestId('home-sidebar-button')).toHaveCSS('opacity', '1', { timeout: 2000 })
  }).toPass()
  await expect(page.locator('[data-section-row]')).toBeHidden()
})

test('1536px: the live home page keeps its sidebar', async ({ page }) => {
  await page.setViewportSize({ width: 1536, height: 800 })
  await page.goto('/')
  await expect(page.getByTestId('home-sidebar')).toBeVisible()
  await expect(page.locator('[data-section-row]')).toHaveCount(0)
})
