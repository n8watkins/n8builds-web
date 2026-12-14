import { test, expect, type Locator, type Page } from '@playwright/test'

/**
 * Pulse's live demo on /builds/pulse (owner, 2026-12-10: "a demo version ...
 * that obviously doesn't work but has dummy data"): Pulse's tray panel on
 * sample data, beside the page's header (components/builds/demos). It loads
 * without moving the page, its controls work by mouse and keyboard, Settings
 * changes only the demo, and nothing in it reaches the network.
 */

function trackErrors(page: Page): string[] {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`))
  page.on('console', (m) => m.type() === 'error' && errors.push(`console: ${m.text()}`))
  return errors
}

async function openDemo(page: Page) {
  await page.goto('/builds/pulse')
  const frame = page.locator('[data-build-demo="pulse"]')
  await frame.scrollIntoViewIfNeeded()
  const panel = frame.getByRole('region', { name: 'Pulse panel' })
  await expect(panel).toBeVisible()
  return { frame, panel }
}

test.describe("Pulse's live demo", () => {
  test("mounts in the still picture's box without moving the page", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    // The header's fade-in slides the frame in; without motion only the demo's own mount could move it.
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.addInitScript(() => {
      ;(window as unknown as { __shift: number }).__shift = 0
      new PerformanceObserver((list) => {
        for (const e of list.getEntries() as unknown as { value: number; hadRecentInput: boolean }[]) if (!e.hadRecentInput) (window as unknown as { __shift: number }).__shift += e.value
      }).observe({ type: 'layout-shift', buffered: true })
    })
    const errors = trackErrors(page)
    const requests: string[] = []
    // Data requests only: the page's own analytics and the Slint badge picture in Settings are not the demo asking for data.
    page.on('request', (r) => {
      if (['fetch', 'xhr', 'websocket', 'eventsource'].includes(r.resourceType()) && !r.url().includes('_rsc=') && !/google/.test(r.url())) requests.push(r.url())
    })
    await page.goto('/builds/pulse')
    const frame = page.locator('[data-build-demo="pulse"]')
    const before = (await frame.boundingBox())!
    await expect(frame.getByRole('region', { name: 'Pulse panel' })).toBeVisible()
    const after = (await frame.boundingBox())!
    expect(Math.abs(after.y - before.y)).toBeLessThan(1)
    expect(Math.abs(after.height - before.height)).toBeLessThan(1)
    // The panel is at its real size on a wide screen.
    const panel = (await frame.locator('section.pulse').boundingBox())!
    expect(Math.round(panel.width)).toBe(380)
    expect(Math.round(panel.height)).toBe(620)
    expect(await page.evaluate(() => (window as unknown as { __shift: number }).__shift)).toBeLessThan(0.01)
    // Clicking around asks the network for nothing.
    const sent = requests.length
    await frame.getByRole('button', { name: /^Network(?! settings)/ }).click()
    await frame.getByRole('button', { name: 'Settings', exact: true }).click()
    await page.keyboard.press('Escape')
    expect(requests.slice(sent)).toEqual([])
    expect(errors).toEqual([])
  })

  test('opens and closes each card on one click, with its range and More', async ({ page }) => {
    const errors = trackErrors(page)
    const { panel } = await openDemo(page)
    for (const [label, card] of [
      [/^Processor \d/, 'Processor details'],
      [/^Memory \d/, 'Memory details'],
      [/^WSL \(Linux\)/, 'WSL (Linux) details'],
      [/^RX 7800 XT/, 'Graphics details'],
      [/^Drive C: free/, 'Drives details'],
      [/^Network(?! settings)/, 'Network details'],
    ] as const) {
      const tile = panel.getByRole('button', { name: label })
      await tile.click()
      await expect(tile).toHaveAttribute('aria-expanded', 'true')
      await expect(panel.getByRole('group', { name: card })).toBeVisible()
      await tile.click()
      await expect(tile).toHaveAttribute('aria-expanded', 'false')
    }
    // The range switch redraws the chart.
    await panel.getByRole('button', { name: /^Memory \d/ }).click()
    const card = panel.getByRole('group', { name: 'Memory details' })
    await card.getByRole('button', { name: '24 hours' }).click()
    await expect(card.getByRole('button', { name: '24 hours' })).toHaveAttribute('aria-pressed', 'true')
    await expect(card.getByText('24 hours ago')).toBeVisible()
    const more = card.getByRole('button', { name: /^More/ })
    await more.click()
    await expect(more).toHaveAttribute('aria-expanded', 'true')
    await expect(card.getByText('312 processes · 4,870 threads')).toBeVisible()
    await more.click()
    await expect(more).toHaveAttribute('aria-expanded', 'false')
    expect(errors).toEqual([])
  })

  test('sorts Top apps, opens a card from an alert, and switches panels', async ({ page }) => {
    const { panel } = await openDemo(page)
    const apps = panel.getByRole('list', { name: 'Top apps' })
    await expect(apps.getByRole('listitem').nth(1)).toContainText('Google Chrome')
    await panel.getByRole('group', { name: 'Sort top apps by' }).getByRole('button', { name: 'Processor' }).click()
    await expect(apps.getByRole('listitem').nth(1)).toContainText('6.4%')

    await panel.getByRole('button', { name: /problems/ }).click()
    const list = panel.getByRole('region', { name: 'Current problems' })
    await expect(list).toContainText('Drive D: almost full')
    await expect(list).toContainText('Drive D: has errors')
    await list.getByRole('button', { name: /Open Drives/ }).first().click()
    await expect(list).toHaveCount(0)
    await expect(panel.getByRole('group', { name: 'Drives details' })).toBeVisible()

    // Heights on screen: on a phone the frame scales the panel down to fit (AppDemoFrame).
    const expanded = (await panel.boundingBox())!.height
    await panel.getByRole('button', { name: 'Switch to the compact view' }).click()
    const compact = (await panel.boundingBox())!
    expect(Math.round(compact.height)).toBeLessThan(400)
    await panel.getByRole('button', { name: 'Switch to the expanded view' }).click()
    expect(Math.round((await panel.boundingBox())!.height)).toBe(Math.round(expanded))
  })

  test('Settings changes the demo only: theme, cards, Task Manager link and tiles', async ({ page }) => {
    const { frame, panel } = await openDemo(page)
    const pageBg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor)
    await panel.getByRole('button', { name: 'Settings', exact: true }).click()
    const settings = panel.getByRole('dialog', { name: 'Settings', exact: true })
    await expect(settings).toBeVisible()
    await expect(settings.getByRole('button', { name: 'Close settings' }).last()).toBeFocused()

    await settings.getByRole('group', { name: 'Appearance' }).getByRole('button', { name: 'Dark' }).click()
    await expect(frame.locator('.pd')).toHaveAttribute('data-theme', 'dark')
    await settings.getByRole('group', { name: 'Appearance' }).getByRole('button', { name: 'Light' }).click()
    await expect(frame.locator('.pd')).toHaveAttribute('data-theme', 'light')
    expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe(pageBg)

    await settings.getByRole('group', { name: 'Task Manager link' }).getByRole('button', { name: 'Header' }).click()
    await settings.getByRole('group', { name: 'Long cards' }).getByRole('button', { name: 'Everything' }).click()
    await settings.getByRole('button', { name: 'Network tile' }).click()
    await settings.getByRole('button', { name: 'Done' }).click()
    await expect(settings).toHaveCount(0)
    await expect(panel.getByRole('button', { name: 'Open Task Manager' })).toBeVisible()
    await expect(panel.getByRole('button', { name: /^Network(?! settings)/ })).toHaveCount(0)
    await panel.getByRole('button', { name: /^Memory \d/ }).click()
    await expect(panel.getByText('312 processes · 4,870 threads')).toBeVisible()

    // Reset puts it all back.
    await frame.getByRole('button', { name: /^Reset/ }).click()
    await expect(panel.getByRole('button', { name: /^Network(?! settings)/ })).toBeVisible()
    await expect(panel.getByRole('button', { name: 'Open Task Manager' })).toHaveCount(0)
  })

  test('stars keep the last one, and a demo-only control says so', async ({ page }) => {
    const { panel } = await openDemo(page)
    await panel.getByRole('button', { name: 'Settings', exact: true }).click()
    const settings = panel.getByRole('dialog', { name: 'Settings', exact: true })
    const rx = settings.getByRole('button', { name: /Show AMD Radeon RX 7800 XT on the Graphics tile/ })
    await expect(rx).toHaveAttribute('aria-pressed', 'true')
    // The last star says it stays, and a click (forced past its aria-disabled) leaves it on.
    await expect(rx).toHaveAttribute('aria-disabled', 'true')
    await rx.click({ force: true })
    await expect(rx).toHaveAttribute('aria-pressed', 'true')
    await settings.getByRole('button', { name: /Show NVIDIA GeForce RTX 4090 on the Graphics tile/ }).click()
    await rx.click()
    await expect(rx).toHaveAttribute('aria-pressed', 'false')

    // Scrolling hides a tip, so bring the switch into view first (as a visitor would) and let the scroll settle.
    const startup = settings.getByRole('switch', { name: 'Start with Windows' })
    await startup.scrollIntoViewIfNeeded()
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))))
    await startup.click()
    await expect(page.locator('[data-build-demo="pulse"]').getByRole('tooltip')).toContainText(/demo/i)
    await expect(settings.getByRole('switch', { name: 'Start with Windows' })).toHaveAttribute('aria-checked', 'false')
  })

  test('works from the keyboard: tips on focus, Esc closes without leaving, and a skip link', async ({ page }) => {
    const { frame, panel } = await openDemo(page)
    const gear = panel.getByRole('button', { name: 'Settings', exact: true })
    await gear.focus()
    await page.keyboard.press('Shift+Tab')
    await page.keyboard.press('Tab')
    await expect(gear).toBeFocused()
    await expect(frame.getByRole('tooltip')).toHaveText('Settings')

    const cpu = panel.getByRole('button', { name: /^Processor \d/ })
    await cpu.focus()
    await page.keyboard.press('Enter')
    await expect(cpu).toHaveAttribute('aria-expanded', 'true')
    await page.keyboard.press('Escape')
    await expect(cpu).toHaveAttribute('aria-expanded', 'false')
    await expect(cpu).toBeFocused()
    await expect(page).toHaveURL(/\/builds\/pulse$/)

    await gear.click()
    await page.keyboard.press('Escape')
    await expect(panel.getByRole('dialog', { name: 'Settings', exact: true })).toHaveCount(0)
    await expect(gear).toBeFocused()

    const skip = page.getByRole('link', { name: 'Skip the Pulse demo' })
    await skip.focus()
    await expect(skip).toBeVisible()
    await page.keyboard.press('Enter')
    await expect(page.getByText('End of the Pulse demo')).toBeFocused()
  })

  for (const view of ['expanded', 'compact'] as const) {
    test(`an open Processor or Memory tile is joined to its card (${view})`, async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 })
      await page.emulateMedia({ reducedMotion: 'reduce' })
      const { panel } = await openDemo(page)
      if (view === 'compact') await panel.getByRole('button', { name: 'Switch to the compact view' }).click()
      const radii = (el: Locator) =>
        el.evaluate((n) => {
          const c = getComputedStyle(n)
          return { tl: parseFloat(c.borderTopLeftRadius), tr: parseFloat(c.borderTopRightRadius), bl: parseFloat(c.borderBottomLeftRadius), br: parseFloat(c.borderBottomRightRadius) }
        })
      for (const [name, label, side] of [
        ['Processor', /^Processor \d/, 'left'],
        ['Memory', /^Memory \d/, 'right'],
      ] as const) {
        const tile = panel.getByRole('button', { name: label })
        // With the list under the tiles scrolled, the card still opens at the top, under its tile.
        await panel.locator('.sc').evaluate((n) => (n.scrollTop = 120))
        await tile.click()
        const card = panel.getByRole('group', { name: `${name} details` })
        await expect(card).toBeVisible()
        await expect.poll(() => panel.locator('.sc').evaluate((n) => n.scrollTop)).toBe(0)
        await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))))
        const t = (await tile.boundingBox())!
        const c = (await card.boundingBox())!
        const joiner = (await card.locator('.jn > i').boundingBox())!
        const body = (await card.locator('.db').boundingBox())!
        // No gap: the card starts where the tile ends, the joiner is the tile's width at the tile's columns.
        expect(Math.abs(c.y - (t.y + t.height))).toBeLessThan(0.5)
        expect(Math.abs(joiner.y - (t.y + t.height))).toBeLessThan(0.5)
        expect(Math.abs(joiner.x - t.x)).toBeLessThan(0.5)
        expect(Math.abs(joiner.width - t.width)).toBeLessThan(0.5)
        expect(Math.abs(body.y - (joiner.y + joiner.height))).toBeLessThan(0.5)
        // The tile squares its bottom corners; the card squares the top corner under the tile and rounds the other.
        const tr = await radii(tile)
        expect([tr.bl, tr.br]).toEqual([0, 0])
        expect(tr.tl).toBeGreaterThan(0)
        const br = await radii(card.locator('.db'))
        expect(side === 'left' ? [br.tl, br.tr > 0] : [br.tr, br.tl > 0]).toEqual([0, true])
        await tile.click()
        await expect(tile).toHaveAttribute('aria-expanded', 'false')
      }
    })
  }

  test('no focus ring after a mouse click, even when focus is moved by script; Tab still shows it', async ({ page }) => {
    const { panel } = await openDemo(page)
    const outline = (el: Locator) => el.evaluate((n) => getComputedStyle(n).outlineStyle)
    const cpu = panel.getByRole('button', { name: /^Processor \d/ })
    await cpu.click()
    await expect(cpu).toBeFocused()
    expect(await outline(cpu)).toBe('none')
    // A script that gives focus back with nothing focused (the browsers then treat it as keyboard focus) after a click.
    const mem = panel.getByRole('button', { name: /^Memory \d/ })
    await mem.click()
    await page.evaluate(() => {
      ;(document.activeElement as HTMLElement).blur()
      document.querySelector<HTMLElement>('[data-build-demo="pulse"] [data-k="mem"]')!.focus()
    })
    await expect(mem).toBeFocused()
    expect(await outline(mem)).toBe('none')
    for (const name of ['Settings', 'Switch to the compact view']) {
      await panel.getByRole('button', { name, exact: true }).click()
      expect(await outline(page.locator(':focus'))).toBe('none')
      if (name === 'Settings') await page.keyboard.press('Escape')
    }
    // The keyboard still gets its ring.
    await page.keyboard.press('Tab')
    await expect(page.locator(':focus')).toBeVisible()
    expect(await outline(page.locator(':focus'))).toBe('solid')
  })

  test('scales down to fit a phone, under the header', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 })
    const errors = trackErrors(page)
    const { frame, panel } = await openDemo(page)
    const box = (await frame.boundingBox())!
    const p = (await panel.boundingBox())!
    expect(p.x).toBeGreaterThanOrEqual(box.x - 1)
    expect(p.x + p.width).toBeLessThanOrEqual(box.x + box.width + 1)
    expect(p.width).toBeLessThan(380)
    const header = (await page.locator('main header').first().boundingBox())!
    expect(box.y).toBeGreaterThanOrEqual(header.y + header.height - 1)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
    await panel.getByRole('button', { name: /^Memory \d/ }).click()
    await expect(panel.getByRole('group', { name: 'Memory details' })).toBeVisible()
    expect(errors).toEqual([])
  })

  // Owner, 2026-12-12: hovering a feature "literally does it on the side panel".
  test.describe('the feature list drives the demo', () => {
    const feature = (page: Page, name: RegExp) => page.getByRole('region', { name: 'What Pulse does' }).getByRole('button', { name })

    test('hovering a feature plays its scene, and Tray only is plain text', async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 })
      const errors = trackErrors(page)
      const { panel } = await openDemo(page)
      await page.mouse.move(5, 5)
      const tray = page.getByRole('region', { name: 'What Pulse does' }).getByRole('listitem').filter({ hasText: 'Tray only' })
      await expect(tray.getByRole('button')).toHaveCount(0)

      await feature(page, /^History per tile/).hover()
      await expect(panel.getByRole('group', { name: 'Memory details' })).toBeVisible()
      await expect(panel.getByRole('button', { name: '24 hours' })).toHaveAttribute('aria-pressed', 'true')
      await feature(page, /^Alerts on the title row/).hover()
      await expect(panel.getByRole('region', { name: 'Current problems' })).toBeVisible()
      await feature(page, /^Pin the drives you want/).hover()
      await expect(panel.getByRole('group', { name: 'Drives details' })).toBeVisible()
      await feature(page, /^Updates itself/).hover()
      await expect(panel.getByRole('dialog', { name: 'Settings', exact: true })).toContainText('Pulse 0.8.0 is available')
      await feature(page, /^WSL card/).hover()
      await expect(panel.getByRole('group', { name: 'WSL (Linux) details' })).toBeVisible()
      await feature(page, /^Live tiles/).hover()
      await expect(panel.getByRole('group', { name: /details$/ })).toHaveCount(0)
      expect(Math.round((await panel.boundingBox())!.height)).toBe(620)

      // Compact is a preview: it goes back when the pointer leaves, unless it was clicked.
      const compact = feature(page, /^Click or Alt\+Shift\+P/)
      await compact.hover()
      await expect.poll(async () => Math.round((await panel.boundingBox())!.height)).toBeLessThan(400)
      await page.mouse.move(5, 5)
      await expect.poll(async () => Math.round((await panel.boundingBox())!.height)).toBe(620)
      await compact.click()
      await page.mouse.move(5, 5)
      await page.waitForTimeout(300)
      expect(Math.round((await panel.boundingBox())!.height)).toBeLessThan(400)
      expect(errors).toEqual([])
    })

    test('keyboard focus plays the scene too, with the feature shown as selected', async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 })
      const { panel } = await openDemo(page)
      await feature(page, /^History per tile/).focus()
      await page.keyboard.press('Tab')
      await expect(feature(page, /^WSL card/)).toBeFocused()
      await expect(panel.getByRole('group', { name: 'WSL (Linux) details' })).toBeVisible()
      await expect(feature(page, /^WSL card/)).toHaveAttribute('aria-pressed', 'true')
      await expect(feature(page, /^History per tile/)).toHaveAttribute('aria-pressed', 'false')
    })

    test('the demo stays in view beside the list from 1024px', async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 800 })
      await openDemo(page)
      await feature(page, /^Click or Alt\+Shift\+P/).scrollIntoViewIfNeeded()
      const frame = (await page.locator('[data-build-demo="pulse"] section.pulse, [data-build-demo="pulse"] [role="region"]').first().boundingBox())!
      expect(frame.y).toBeGreaterThanOrEqual(0)
      expect(frame.y + 300).toBeLessThan(800)
    })

    test('on a phone, a tap plays the scene and brings the demo into view', async ({ browser }) => {
      const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })
      const page = await context.newPage()
      await page.goto('/builds/pulse')
      const panel = page.locator('[data-build-demo="pulse"]').getByRole('region', { name: 'Pulse panel' })
      await expect(panel).toBeVisible()
      const wsl = feature(page, /^WSL card/)
      await wsl.scrollIntoViewIfNeeded()
      await wsl.tap()
      await expect(wsl).toHaveAttribute('aria-pressed', 'true')
      await expect(panel.getByRole('group', { name: 'WSL (Linux) details' })).toBeVisible()
      await expect.poll(async () => (await panel.boundingBox())!.y).toBeGreaterThanOrEqual(0)
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
      await context.close()
    })
  })
})
