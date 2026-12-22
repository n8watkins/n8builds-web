import { test, expect, type Locator, type Page } from '@playwright/test'

/**
 * Scribe's live demo on /builds/scribe (owner, 2026-12-12: "a working web app
 * version ... on the build page"): Scribe's window on sample data, beside
 * "What Scribe does" (components/builds/demos/scribe). It loads without moving the
 * page, a scripted dictation plays through the pill into History and Home,
 * its pages work by mouse and keyboard, the theme restyles it, controls that
 * would act on a PC only say so, and nothing in it reaches the network.
 */

function trackErrors(page: Page): string[] {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`))
  page.on('console', (m) => m.type() === 'error' && errors.push(`console: ${m.text()}`))
  return errors
}

async function openDemo(page: Page) {
  await page.goto('/builds/scribe')
  const frame = page.locator('[data-build-demo="scribe"]')
  await frame.scrollIntoViewIfNeeded()
  const app = frame.getByRole('group', { name: 'Scribe window' })
  await expect(app).toBeVisible()
  return { frame, app }
}

/** Opens a page from the sidebar. */
async function goTo(app: Locator, label: string) {
  await app.getByRole('navigation', { name: 'Scribe pages' }).getByRole('button', { name: label, exact: true }).click()
  await expect(app.getByRole('heading', { level: 1, name: label })).toBeVisible()
}

test.describe("Scribe's live demo", () => {
  // A phone watches the window rather than using it (its own tests below set a phone size), so the
  // tests that use the window run at desktop and tablet sizes.
  test.skip(({ isMobile }) => isMobile, 'a phone watches the window; the phone tests set their own size')
  test("mounts in the still picture's box without moving the page, and asks the network for nothing", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.addInitScript(() => {
      ;(window as unknown as { __shift: number }).__shift = 0
      new PerformanceObserver((list) => {
        for (const e of list.getEntries() as unknown as { value: number; hadRecentInput: boolean }[]) if (!e.hadRecentInput) (window as unknown as { __shift: number }).__shift += e.value
      }).observe({ type: 'layout-shift', buffered: true })
    })
    const errors = trackErrors(page)
    const requests: string[] = []
    page.on('request', (r) => {
      if (['fetch', 'xhr', 'websocket', 'eventsource'].includes(r.resourceType()) && !r.url().includes('_rsc=') && !/google/.test(r.url())) requests.push(r.url())
    })
    await page.goto('/builds/scribe')
    const frame = page.locator('[data-build-demo="scribe"]')
    // The window loads as it nears the screen, so measure its place on the page, not on the screen.
    const place = () => frame.evaluate((el) => ({ y: el.getBoundingClientRect().top + window.scrollY, height: el.getBoundingClientRect().height }))
    const before = await place()
    await frame.scrollIntoViewIfNeeded()
    await expect(frame.getByRole('group', { name: 'Scribe window' })).toBeVisible()
    const after = await place()
    expect(Math.abs(after.y - before.y)).toBeLessThan(1)
    expect(Math.abs(after.height - before.height)).toBeLessThan(1)
    expect(await page.evaluate(() => (window as unknown as { __shift: number }).__shift)).toBeLessThan(0.01)
    const sent = requests.length
    const app = frame.getByRole('group', { name: 'Scribe window' })
    for (const label of ['History', 'Words', 'Models & language', 'Appearance', 'Home']) await goTo(app, label)
    await app.getByRole('button', { name: 'Start' }).click()
    await expect(app.getByRole('button', { name: 'Start' })).toBeVisible({ timeout: 15_000 })
    expect(requests.slice(sent)).toEqual([])
    expect(errors).toEqual([])
  })

  test('plays a dictation: the pill shows the words as they come, then it lands in History and on Home', async ({ page }) => {
    const errors = trackErrors(page)
    const { app } = await openDemo(page)
    const words = Number((await app.getByRole('region', { name: 'Your stats' }).getByText('Dictations today').locator('..').locator('strong').textContent())!.trim())
    await app.getByRole('button', { name: 'Start' }).click()
    await expect(app.locator('[data-pill="recording"]')).toBeVisible()
    await expect(app.getByText('Capturing audio')).toBeVisible()
    // The words arrive in pieces, as heard: replacements come only with the finished text.
    await expect(app.locator('[data-pill="recording"]')).toContainText('type script', { timeout: 5000 })
    await expect(app.locator('[data-pill="transcribing"]')).toBeVisible({ timeout: 8000 })
    const done = app.locator('[data-pill="done"]')
    await expect(done).toBeVisible({ timeout: 5000 })
    await expect(done).toContainText('TypeScript')
    await expect(done).toContainText('GitHub')
    // Home: the stats count it, and it is the last transcript.
    const stat = app.getByRole('region', { name: 'Your stats' }).getByText('Dictations today').locator('..').locator('strong')
    await expect(stat).toHaveText(String(words + 1))
    await expect(app.getByRole('region', { name: 'Last transcript' })).toContainText('Push the TypeScript fix to GitHub')
    await expect(done).toBeHidden({ timeout: 6000 })
    await goTo(app, 'History')
    await expect(app.getByRole('region', { name: 'Transcript archive' }).getByRole('listitem').first()).toContainText('Push the TypeScript fix to GitHub')
    expect(errors).toEqual([])
  })

  test('Stop ends a dictation early with what was heard, and Discard saves nothing', async ({ page }) => {
    const { app } = await openDemo(page)
    await app.getByRole('button', { name: 'Start' }).click()
    await app.getByRole('button', { name: 'Discard' }).click()
    await expect(app.locator('[data-pill]')).toHaveCount(0)
    await expect(app.getByText('Ready for dictation')).toBeVisible()
    await app.getByRole('button', { name: 'Start' }).click()
    await expect(app.locator('[data-pill="recording"]')).not.toContainText('Listening', { timeout: 5000 })
    // The pill is a Stop button too, as the app's is.
    await app.getByRole('button', { name: 'Stop dictation' }).click()
    await expect(app.locator('[data-pill="done"]')).toBeVisible({ timeout: 5000 })
  })

  test('History: search, tabs, copy, and delete with a confirm that keeps focus in the demo', async ({ page, context, browserName }) => {
    // Only Chromium has clipboard permissions to grant; elsewhere the copy is checked by its notice.
    if (browserName === 'chromium') await context.grantPermissions(['clipboard-read', 'clipboard-write'])
    const { app } = await openDemo(page)
    await goTo(app, 'History')
    const archive = app.getByRole('region', { name: 'Transcript archive' })
    const rows = archive.getByRole('listitem')
    const count = await rows.count()
    expect(count).toBeGreaterThan(3)
    await app.getByRole('searchbox', { name: 'Search transcripts' }).fill('design review')
    await expect(rows).toHaveCount(1)
    await expect(rows.first().locator('mark')).toHaveText('design review')
    await rows.first().getByRole('button', { name: 'Copy' }).click()
    await expect(app.getByText('Copied to clipboard')).toBeVisible()
    if (browserName === 'chromium') expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('design review')
    await rows.first().getByRole('button', { name: 'Delete' }).click()
    const dialog = app.getByRole('alertdialog', { name: 'Delete this transcript?' })
    await expect(dialog).toBeVisible()
    await expect(dialog.getByRole('button', { name: 'Cancel' })).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    await expect(rows).toHaveCount(1)
    await rows.first().getByRole('button', { name: 'Delete' }).click()
    await dialog.getByRole('button', { name: 'Delete transcript' }).click()
    await expect(archive.getByText('Nothing matches.')).toBeVisible()
    await app.getByRole('searchbox', { name: 'Search transcripts' }).fill('')
    await expect(rows).toHaveCount(count - 1)
    await app.getByRole('tab', { name: 'Notes' }).click()
    await expect(app.getByRole('region', { name: 'Notes' }).getByRole('listitem').first()).toContainText('Note')
  })

  test('Words: a new replacement is used by the next dictation, and one can be removed', async ({ page }) => {
    const { app } = await openDemo(page)
    await goTo(app, 'Words')
    const list = app.getByRole('list', { name: 'Replacements' })
    const n = await list.getByRole('listitem').count()
    await app.getByRole('textbox', { name: 'Heard' }).fill('get hub')
    await app.getByRole('textbox', { name: 'Written' }).fill('GitLab')
    await app.getByRole('button', { name: 'Add', exact: true }).click()
    await expect(list.getByRole('listitem')).toHaveCount(n)
    await expect(list).toContainText('GitLab')
    await list.getByRole('button', { name: 'Remove sequel light' }).click()
    await expect(list.getByRole('listitem')).toHaveCount(n - 1)
    await app.getByRole('button', { name: 'Start' }).click()
    await expect(app.locator('[data-pill="done"]')).toContainText('GitLab', { timeout: 12_000 })
    await expect(app.locator('[data-pill="done"]')).toContainText('sequel light')
  })

  test('Appearance restyles the demo, Models picks a downloaded model, and downloads only say so', async ({ page }) => {
    const { app } = await openDemo(page)
    const bg = () => app.evaluate((el) => getComputedStyle(el).getPropertyValue('--s-bg').trim())
    const dark = await bg()
    await goTo(app, 'Appearance')
    await app.getByRole('radio', { name: /^Pewter/ }).click()
    await expect(app).toHaveAttribute('data-theme-name', 'daylight')
    expect(await bg()).not.toBe(dark)
    expect(await app.evaluate((el) => getComputedStyle(el).colorScheme)).toBe('light')
    // The arrow keys move through the themes, as a radio group's do.
    await page.keyboard.press('ArrowRight')
    await expect(app).toHaveAttribute('data-theme-name', 'custom')
    await expect(app.getByLabel('Accent', { exact: true })).toBeVisible()

    await goTo(app, 'Models & language')
    await app.getByRole('radio', { name: 'Use Large v3 Turbo Q5_0 (Multilingual)' }).check()
    await expect(app.getByRole('region', { name: 'Active model' })).toContainText('Large v3 Turbo')
    await expect(app.getByRole('radio', { name: /not downloaded/ }).first()).toBeDisabled()
    const download = app.getByRole('button', { name: /^Download / }).first()
    await download.click()
    await expect(app.getByRole('tooltip')).toContainText('Demo: on a real PC this downloads')
    await goTo(app, 'Home')
    await expect(app.getByRole('button', { name: /^Model: Large v3 Turbo/ })).toBeVisible()
  })

  test('works from the keyboard: Ctrl+K searches the pages, and the pages it leaves out say why', async ({ page }) => {
    const { app } = await openDemo(page)
    await app.getByRole('button', { name: 'Start' }).focus()
    await page.keyboard.press('Control+k')
    const search = app.getByRole('combobox', { name: 'Search settings' })
    await expect(search).toBeFocused()
    await page.keyboard.type('hotk')
    await expect(app.getByRole('option', { name: 'Hotkeys' })).toBeVisible()
    await page.keyboard.press('Enter')
    await expect(app.getByRole('heading', { level: 1, name: 'Hotkeys' })).toBeFocused()
    await goTo(app, 'General')
    await expect(app.getByRole('region', { name: 'General' })).toContainText('This page works with your PC')
    await app.getByRole('button', { name: 'Back to Home' }).click()
    await expect(app.getByRole('heading', { level: 1, name: 'Home' })).toBeVisible()
    // A window button that would act on the PC says so, by keyboard too.
    await app.getByRole('button', { name: 'Close' }).focus()
    await page.keyboard.press('Enter')
    await expect(app.getByRole('tooltip')).toContainText('Demo: on a real PC this hides Scribe in the tray')
  })

  // As Pulse's (owner, 2026-12-12): hovering a feature beside the demo "literally does it".
  // Owner, 2026-12-12: nothing reverts when the pointer leaves. Owner, 2026-12-20: a click sets the
  // feature up for the visitor to do, and holds it until the pointer has left the list.
  test('hovering a feature previews its scene; a clicked one stays while the pointer goes to the window', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    const { app } = await openDemo(page)
    const feature = (name: RegExp) => page.getByRole('region', { name: 'What Scribe does' }).getByRole('button', { name })
    await feature(/^Searchable history/).hover()
    await expect(app.getByRole('heading', { level: 1, name: 'History' })).toBeVisible()
    await feature(/^Notes and export/).hover()
    await expect(app.getByRole('tab', { name: 'Notes' })).toHaveAttribute('aria-selected', 'true')
    await feature(/^11 Whisper models/).hover()
    await expect(app.getByRole('heading', { level: 1, name: 'Models & language' })).toBeVisible()
    await feature(/^Text as you talk/).hover()
    await expect(app.locator('[data-pill="recording"]')).toContainText('type script')
    // Seven themes opens Appearance on the themes and leaves the look alone.
    await feature(/^Seven themes/).click()
    await expect(app.getByRole('heading', { level: 1, name: 'Appearance' })).toBeVisible()
    await expect(app).toHaveAttribute('data-theme-name', 'midnight')
    await expect(feature(/^Seven themes/)).toHaveAttribute('aria-pressed', 'true')
    // The click hands the window over: the focus is on the control to use.
    await expect(app.locator(':focus')).toHaveCount(1)
    // Clicked, it holds: crossing another feature on the way to the window changes nothing
    // (well past the short rest a preview waits for), nor does leaving the list.
    await feature(/^Searchable history/).hover()
    await page.waitForTimeout(400)
    await expect(app.getByRole('heading', { level: 1, name: 'Appearance' })).toBeVisible()
    await page.mouse.move(5, 5)
    await expect(app.getByRole('heading', { level: 1, name: 'Appearance' })).toBeVisible()
    await expect(feature(/^Seven themes/)).toHaveAttribute('aria-pressed', 'true')
    // Back on the list, pointing previews again, and a preview never takes the focus.
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur())
    await feature(/^Notes and export/).hover()
    await expect(app.getByRole('tab', { name: 'Notes' })).toHaveAttribute('aria-selected', 'true')
    await expect(app.locator(':focus')).toHaveCount(0)
    // Reset puts the window back on Home, and pointing still previews.
    await page.getByRole('button', { name: /^Reset/ }).click()
    await expect(app.getByRole('heading', { level: 1, name: 'Home' })).toBeVisible()
    await feature(/^Searchable history/).hover()
    await expect(app.getByRole('heading', { level: 1, name: 'History' })).toBeVisible()
  })

  test('Reset puts the sample data back', async ({ page }) => {
    const { frame, app } = await openDemo(page)
    await goTo(app, 'History')
    await app.getByRole('button', { name: 'Clear all' }).click()
    await app.getByRole('alertdialog').getByRole('button', { name: 'Clear all' }).click()
    await expect(app.getByText('Your dictations show up here, newest first.')).toBeVisible()
    await frame.getByRole('button', { name: /^Reset/ }).click()
    const again = frame.getByRole('group', { name: 'Scribe window' })
    await expect(again.getByRole('heading', { level: 1, name: 'Home' })).toBeVisible()
    await goTo(again, 'History')
    await expect(again.getByRole('region', { name: 'Transcript archive' }).getByRole('listitem').first()).toBeVisible()
  })

  // Owner, 2026-12-12: phone visitors "see Scribe in action before they download it on Windows":
  // the same desktop window scaled down, to watch, driven by full-size controls outside it.
  for (const width of [360, 390]) {
    test(`a phone at ${width}px watches the desktop window, played from outside it`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 })
      // No smooth scrolling, so the window is where it ends up when the test taps it.
      await page.emulateMedia({ reducedMotion: 'reduce' })
      const errors = trackErrors(page)
      const { frame, app } = await openDemo(page)
      // The whole window, sidebar and all, the full width of the screen.
      await expect(app.getByRole('navigation', { name: 'Scribe pages' })).toBeVisible()
      const a = (await app.boundingBox())!
      // The page's width, less the scrollbar gutter a desktop browser keeps (scrollbar-gutter: stable).
      const inner = await page.evaluate(() => Math.round(document.body.getBoundingClientRect().width))
      expect(Math.round(a.x)).toBe(0)
      expect(Math.round(a.width)).toBe(inner)
      expect(Math.round(a.height)).toBe(Math.round((inner * 620) / 800))
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
      // A full-size button outside it plays a dictation.
      const play = frame.getByRole('button', { name: 'Play a dictation' })
      expect((await play.boundingBox())!.height).toBeGreaterThanOrEqual(44)
      await play.click()
      await expect(app.locator('[data-pill="recording"]')).toBeVisible()
      await expect(app.locator('[data-pill="done"]')).toBeVisible({ timeout: 12_000 })
      // A tap on a feature plays its scene.
      await page.getByRole('region', { name: 'What Scribe does' }).getByRole('button', { name: /^Searchable history/ }).click()
      await expect(app.getByRole('heading', { level: 1, name: 'History' })).toBeVisible()
      // A tap on the window, or the button under it, opens it larger, turned sideways on an upright phone;
      // Close puts it back and gives the focus back to that button.
      // The list sits under the window here, so go back up to it.
      await play.scrollIntoViewIfNeeded()
      await app.scrollIntoViewIfNeeded()
      const now = (await app.boundingBox())!
      await page.mouse.click(now.x + now.width / 2, now.y + now.height / 2)
      await expect(page.getByRole('dialog', { name: 'The Scribe demo, larger' })).toBeVisible()
      await page.keyboard.press('Escape')
      await frame.getByRole('button', { name: 'Open larger' }).click()
      const larger = page.getByRole('dialog', { name: 'The Scribe demo, larger' })
      await expect(larger).toBeVisible()
      const big = (await app.boundingBox())!
      expect(big.height).toBeGreaterThan(a.width)
      await larger.getByRole('button', { name: 'Close the larger view' }).click()
      await expect(larger).toBeHidden()
      await expect(frame.getByRole('button', { name: 'Open larger' })).toBeFocused()
      expect(errors).toEqual([])
    })
  }

  // Owner, 2026-12-12: "never scroll sideways".
  for (const width of [360, 390, 768]) {
    test(`nothing on the page scrolls sideways at ${width}px, with the demo playing or opened larger`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 })
      const { frame, app } = await openDemo(page)
      // How far the page scrolls sideways: its content past the width it shows (the gutter aside).
      const sideways = () => page.evaluate(() => Math.max(0, document.documentElement.scrollWidth - document.body.getBoundingClientRect().width))
      expect(await sideways()).toBe(0)
      if (width < 640) {
        await frame.getByRole('button', { name: 'Play a dictation' }).click()
        await expect(app.locator('[data-pill="recording"]')).toBeVisible()
        expect(await sideways()).toBe(0)
        await frame.getByRole('button', { name: 'Open larger' }).click()
        expect(await sideways()).toBe(0)
      } else {
        await app.getByRole('button', { name: 'Start' }).click()
        await expect(app.locator('[data-pill="recording"]')).toBeVisible()
        expect(await sideways()).toBe(0)
      }
    })
  }

  test('tablets and desktops have no Play a dictation button: the window is the control', async ({ page }) => {
    await page.setViewportSize({ width: 768, height: 900 })
    const { frame } = await openDemo(page)
    await expect(frame.getByRole('button', { name: 'Play a dictation' })).toBeHidden()
  })
})
