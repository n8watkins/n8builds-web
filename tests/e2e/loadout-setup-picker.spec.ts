import { test, expect, type Page } from '@playwright/test'

/**
 * The dev setup picker (components/sections/DevSetupPicker.tsx), on the sidebar
 * preview only (owner, 2026-12-13: "make the dev setup a little more
 * interactive"): pick a piece of the setup by a click, a tap or the arrow
 * keys, and the panel under the chips says what it is and what it is for, from
 * data/loadout.tsx. / keeps the plain chips.
 */

test.use({ contextOptions: { reducedMotion: 'reduce' } })

const setup = (page: Page) => page.locator('#my-setup')
const tabs = (page: Page) => setup(page).getByRole('tablist', { name: /My dev setup/ })
const panel = (page: Page) => setup(page).getByRole('tabpanel')

async function open(page: Page) {
  await page.goto('/preview/sidebar')
  await setup(page).scrollIntoViewIfNeeded()
  // Hydrated: the picked chip is the one in the tab order.
  await expect(tabs(page).getByRole('tab', { selected: true })).toHaveAttribute('tabindex', '0')
}

test('/ keeps the plain chips, with no picker', async ({ page }) => {
  await page.goto('/')
  await expect(setup(page).getByRole('list', { name: 'My dev setup at a glance' })).toBeVisible()
  await expect(page.locator('[data-setup-picker]')).toHaveCount(0)
  await expect(setup(page).getByRole('tab')).toHaveCount(0)
})

test('the preview opens on the PC, with what it is for, and one panel showing', async ({ page }) => {
  await open(page)
  await expect(tabs(page).getByRole('tab')).toHaveText([
    'Ryzen 7 9700X',
    'Windows 11',
    'WSL2 Ubuntu',
    'Windows Terminal',
    'zsh',
    'tmux',
    'herdr',
    'Neovim',
    'VS Code',
    'Claude Code',
    'Codex',
    'Monitor',
    'Keyboard',
    'Mouse',
    'Mic',
  ])
  await expect(tabs(page).getByRole('tab', { name: 'Ryzen 7 9700X' })).toHaveAttribute('aria-selected', 'true')
  await expect(panel(page)).toHaveCount(1)
  await expect(panel(page)).toContainText('The rig')
  await expect(panel(page)).toContainText('AMD Ryzen 7 9700X')
  await expect(panel(page)).toContainText('8 Zen 5 cores / 16 threads for compiling')
  await expect(panel(page).getByRole('link', { name: 'See the gear' })).toHaveAttribute('href', '/loadout#gear')
})

test('a click picks a piece and shows what it is for, and its link', async ({ page, isMobile }) => {
  test.skip(isMobile, 'a tap: the next test')
  await open(page)
  await tabs(page).getByRole('tab', { name: 'herdr' }).click()
  await expect(tabs(page).getByRole('tab', { name: 'herdr' })).toHaveAttribute('aria-selected', 'true')
  await expect(panel(page)).toHaveAttribute('aria-labelledby', 'setup-tab-herdr')
  await expect(panel(page)).toContainText('agent multiplexer')
  await expect(panel(page)).toContainText('The runtime my coding agents live on')
  await expect(panel(page).getByRole('link', { name: 'More on herdr' })).toHaveAttribute('href', '/loadout#herdr')
  // A piece with no line of its own shows what it sits with.
  await tabs(page).getByRole('tab', { name: 'WSL2 Ubuntu' }).click()
  await expect(panel(page)).toContainText('Set up with: 16 GB RAM (+ 16 GB swap), 14 processors, Mirrored networking')
})

test('a tap picks a piece, including one scrolled in from the end of the row', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'a touch screen')
  await open(page)
  const mic = tabs(page).getByRole('tab', { name: 'Mic' })
  await mic.scrollIntoViewIfNeeded()
  await mic.tap()
  await expect(mic).toHaveAttribute('aria-selected', 'true')
  await expect(panel(page)).toContainText('The desk')
  await expect(panel(page)).toContainText('Fifine USB mic')
  // The row scrolls sideways; the page does not.
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(await page.evaluate(() => window.innerWidth))
})

test('the arrow keys, Home and End move the pick, and Tab leaves for the panel', async ({ page }) => {
  await open(page)
  const first = tabs(page).getByRole('tab', { name: 'Ryzen 7 9700X' })
  await first.focus()
  await page.keyboard.press('ArrowRight')
  const windows = tabs(page).getByRole('tab', { name: 'Windows 11' })
  await expect(windows).toBeFocused()
  await expect(windows).toHaveAttribute('aria-selected', 'true')
  await expect(panel(page)).toContainText('Runs on: AMD Ryzen 7 9700X (8 cores), 31 GB RAM')
  await page.keyboard.press('End')
  await expect(tabs(page).getByRole('tab', { name: 'Mic' })).toBeFocused()
  await expect(panel(page)).toContainText('Fifine USB mic')
  // Round the end, back to the start.
  await page.keyboard.press('ArrowRight')
  await expect(first).toBeFocused()
  await page.keyboard.press('ArrowLeft')
  await expect(tabs(page).getByRole('tab', { name: 'Mic' })).toBeFocused()
  await page.keyboard.press('Home')
  await expect(first).toHaveAttribute('aria-selected', 'true')
  // Only the picked chip is in the tab order: Tab goes on to the panel's link.
  await page.keyboard.press('Tab')
  await expect(panel(page).getByRole('link', { name: 'See the gear' })).toBeFocused()
})

test('the picker is no taller on a phone than the chips it replaces', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'a phone')
  await page.goto('/')
  const before = (await setup(page).boundingBox())!.height
  await open(page)
  const after = (await setup(page).boundingBox())!.height
  expect(after).toBeLessThanOrEqual(before)
  // Every panel fits the one cell: picking another never changes the height.
  await tabs(page).getByRole('tab', { name: 'herdr' }).tap()
  expect((await setup(page).boundingBox())!.height).toBe(after)
})
