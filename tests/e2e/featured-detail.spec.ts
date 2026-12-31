import { test, expect, type Locator, type Page } from '@playwright/test'

/**
 * The slim Featured's detail view on the preview at /preview/sidebar (owner,
 * 2026-12-13: "a detailed modal view of the featured content", then "improve the
 * ux ui of the detailed view"): each clip card opens its build's detail in a
 * modal, by its Details button or its clip, at #featured-<slug> for a link. The
 * clip is the stage and the build's features drive it; one primary action sits
 * in a bar pinned to the foot; previous and next (buttons, arrow keys, a swipe)
 * move between the builds; Back, Escape, the close buttons and the backdrop
 * close it, and focus goes back to the card. The live homepage has none of it.
 */

const BUILDS = {
  openping: { title: 'OpenPing', primary: /^Host your own/, href: 'https://openping.n8builds.dev/install' },
  'portfolio-rank': { title: 'Portfolio Rank', primary: /^Vote in a face-off/, href: 'https://portfoliorank.dev/play' },
} as const

const dialog = (page: Page) => page.locator('dialog[data-featured-dialog]')

/** The vertical middle of a box. */
async function middle(locator: Locator) {
  const box = (await locator.boundingBox())!
  return box.y + box.height / 2
}

/** Star | GitHub sits on the right, level with the title's line. */
async function expectRepoLevelWithTitle(scope: Locator) {
  const title = scope.locator('[data-title]').first()
  const repo = scope.locator('[data-header-repo]').first()
  await expect(repo.getByRole('group', { name: / on GitHub$/ })).toBeVisible()
  expect(Math.abs((await middle(repo)) - (await middle(title)))).toBeLessThanOrEqual(6)
  const t = (await title.boundingBox())!
  const r = (await repo.boundingBox())!
  expect(r.x).toBeGreaterThan(t.x + t.width - 1)
}

/** Opens a build's detail by its card's Details button, once the page has hydrated. */
async function openDetail(page: Page, title: string) {
  const open = page.getByRole('button', { name: `Details of ${title}` })
  await expect(open).toBeEnabled()
  await open.click()
  await expect(dialog(page)).toBeVisible()
  return open
}

/**
 * A finger dragged sideways across the detail's body. Real touch events where the engine can make
 * them (Chromium); WebKit has no Touch constructor and desktop Firefox no TouchEvent, so there the
 * same touchstart and touchend go out as plain events carrying the touch lists the handler reads.
 */
async function swipe(page: Page, dx: number) {
  await page.locator('[data-detail-body]').evaluate((el, dx) => {
    const box = el.getBoundingClientRect()
    const x = box.left + box.width / 2
    const y = box.top + 120
    const send = (type: string, touches: number[], changed: number) => {
      try {
        const touch = (cx: number) => new Touch({ identifier: 1, target: el, clientX: cx, clientY: y })
        el.dispatchEvent(new TouchEvent(type, { bubbles: true, touches: touches.map(touch), changedTouches: [touch(changed)] }))
      } catch {
        const event = new Event(type, { bubbles: true })
        const point = (cx: number) => ({ identifier: 1, target: el, clientX: cx, clientY: y })
        Object.defineProperties(event, { touches: { value: touches.map(point) }, changedTouches: { value: [point(changed)] } })
        el.dispatchEvent(event)
      }
    }
    send('touchstart', [x], x)
    send('touchend', [], x + dx)
  }, dx)
}

test.describe('reduced motion', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } })

  test('each card shows its clip poster, Star | GitHub level with its name, and its two actions', async ({ page }) => {
    const clipRequests: string[] = []
    page.on('request', (r) => {
      if (/\/builds\/(openping|portfolio-rank)\/clip(-phone)?\.(webm|mp4)/.test(r.url())) clipRequests.push(r.url())
    })
    await page.goto('/preview/sidebar')
    for (const [slug, b] of Object.entries(BUILDS)) {
      const card = page.locator('#featured').getByRole('article', { name: b.title })
      await card.scrollIntoViewIfNeeded()
      await expect(card).toHaveAttribute('id', `featured-${slug}`)
      await expect(card.locator('[data-tour-poster]')).toBeVisible()
      await expect(card.locator('video')).toHaveCount(1)
      await expect(card.getByRole('link', { name: b.primary })).toHaveAttribute('href', b.href)
      await expect(card.getByRole('button', { name: `Details of ${b.title}` })).toBeEnabled()
      await expectRepoLevelWithTitle(card)
    }
    // Under reduced motion no clip loads, in the cards or in an open detail, and the modal does not animate.
    await openDetail(page, 'OpenPing')
    await expect(dialog(page).locator('[data-tour-poster]')).toBeVisible()
    await expect(page.locator('video source')).toHaveCount(0)
    expect(await dialog(page).evaluate((d) => getComputedStyle(d).transitionDuration.split(',').every((s) => parseFloat(s) === 0))).toBe(true)
    expect(clipRequests).toEqual([])
  })

  test('Details opens the detail by mouse, the close button closes it and focus goes back', async ({ page }) => {
    await page.goto('/preview/sidebar')
    for (const [slug, b] of Object.entries(BUILDS)) {
      const open = await openDetail(page, b.title)
      const d = dialog(page)
      await expect(d).toHaveAttribute('data-featured-dialog', slug)
      await expect(page.getByRole('dialog', { name: b.title })).toBeVisible()
      await expect(page).toHaveURL(new RegExp(`#featured-${slug}$`))
      await expect(page.locator('html')).toHaveClass(/modal-open/)
      // What it shows: the clip as the stage, its features, its tags by its name and every way in.
      await expect(d.locator('[data-detail-stage="clip"] [data-tour]')).toHaveCount(1)
      await expect(d.getByRole('list', { name: `What ${b.title} does` }).getByRole('listitem')).not.toHaveCount(0)
      await expect(d.locator('[data-detail-header] [data-detail-tags] li')).not.toHaveCount(0)
      await expect(d.locator('[data-detail-actions]').getByRole('link', { name: b.primary })).toHaveAttribute('href', b.href)
      await expect(d.getByRole('link', { name: `Full story of ${b.title}` })).toHaveAttribute('href', `/builds/${slug}`)
      await expect(d.getByRole('link', { name: `Star ${b.title} on GitHub (opens in a new tab)` })).toHaveAttribute('href', /^https:\/\/github\.com\/n8watkins\//)
      await expectRepoLevelWithTitle(d)

      await d.getByRole('button', { name: `Close the ${b.title} details` }).click()
      await expect(d).toBeHidden()
      await expect(page).not.toHaveURL(/#featured-/)
      await expect(page.locator('html')).not.toHaveClass(/modal-open/)
      await expect(open).toBeFocused()
    }
  })

  test('picking a feature shows its screenshot on the stage, and Watch it in use brings the clip back', async ({ page }) => {
    await page.goto('/preview/sidebar')
    await openDetail(page, 'OpenPing')
    const d = dialog(page)
    const stage = d.locator('[data-detail-stage]')
    const feature = d.getByRole('button', { name: /^Every kind of check/ })
    await expect(feature).toHaveAttribute('aria-pressed', 'false')
    await feature.click()
    await expect(feature).toHaveAttribute('aria-pressed', 'true')
    await expect(stage).toHaveAttribute('data-detail-stage', 'shot-0')
    await expect(stage.locator('[data-detail-shot]')).toBeVisible()
    await expect(stage.locator('[data-detail-shot]')).toHaveAttribute('alt', /OpenPing features/)
    await expect(d.locator('[data-detail-caption]')).toHaveText('Every kind of check')
    // A feature with no screenshot is plain text, not a control that does nothing.
    await expect(d.getByRole('button', { name: /^Alerts where you are/ })).toHaveCount(0)
    await expect(d.locator('[data-scene-text]')).toContainText('Alerts where you are')
    await d.getByRole('button', { name: /^Watch it in use/ }).click()
    await expect(stage).toHaveAttribute('data-detail-stage', 'clip')
    await expect(stage.locator('[data-tour]')).toBeVisible()
  })

  test('a click on the card clip opens it, and a click on the backdrop closes it', async ({ page }) => {
    await page.goto('/preview/sidebar')
    const card = page.locator('#featured').getByRole('article', { name: 'Portfolio Rank' })
    await card.scrollIntoViewIfNeeded()
    await expect(card.getByRole('button', { name: 'Details of Portfolio Rank' })).toBeEnabled()
    await card.locator('[data-detail-cover]').click()
    await expect(dialog(page)).toHaveAttribute('data-featured-dialog', 'portfolio-rank')
    await expect(dialog(page)).toBeVisible()
    // The backdrop: the top corner of the viewport, outside the dialog (and above a phone's sheet).
    await page.mouse.click(3, 3)
    await expect(dialog(page)).toBeHidden()
    await expect(card.getByRole('button', { name: 'Details of Portfolio Rank' })).toBeFocused()
  })

  test('by keyboard: Enter opens it, Tab stays inside it, Escape closes it and focus goes back', async ({ page }) => {
    await page.goto('/preview/sidebar')
    const open = page.getByRole('button', { name: 'Details of OpenPing' })
    await expect(open).toBeEnabled()
    await open.focus()
    await expect(open).toBeFocused()
    await page.keyboard.press('Enter')
    const d = dialog(page)
    await expect(d).toBeVisible()
    for (let i = 0; i < 16; i++) {
      await page.keyboard.press('Tab')
      expect(await page.evaluate(() => !!document.activeElement?.closest('dialog[open]') || document.activeElement === document.body)).toBe(true)
    }
    await page.keyboard.press('Escape')
    await expect(d).toBeHidden()
    await expect(open).toBeFocused()
    await expect(page).not.toHaveURL(/#featured-/)
  })

  test('every control in the detail shows a focus ring', async ({ page }) => {
    await page.goto('/preview/sidebar')
    await openDetail(page, 'OpenPing')
    const controls = dialog(page).locator('a:visible, button:visible')
    const count = await controls.count()
    expect(count).toBeGreaterThan(8)
    for (let i = 0; i < count; i++) {
      const c = controls.nth(i)
      await c.focus()
      if (!(await c.evaluate((el) => el === document.activeElement))) continue
      await page.keyboard.press('Shift+Tab')
      await page.keyboard.press('Tab')
      const style = await page.evaluate(() => {
        const s = getComputedStyle(document.activeElement!)
        return { outline: s.outlineStyle, width: parseFloat(s.outlineWidth), shadow: s.boxShadow }
      })
      expect(style.outline !== 'none' && style.width > 0, `focus ring on control ${i}`).toBe(true)
    }
  })

  test('Back closes it and leaves no history entry behind', async ({ page }) => {
    await page.goto('/')
    await page.goto('/preview/sidebar')
    const open = await openDetail(page, 'OpenPing')
    await page.goBack()
    await expect(dialog(page)).toBeHidden()
    await expect(page).toHaveURL(/\/preview\/sidebar$/)
    await expect(open).toBeFocused()
    // Closing it with its button steps back off its entry too: one Back now leaves the page.
    await openDetail(page, 'Portfolio Rank')
    await dialog(page).getByRole('button', { name: 'Close the Portfolio Rank details' }).click()
    await expect(dialog(page)).toBeHidden()
    await expect(page).toHaveURL(/\/preview\/sidebar$/)
    await page.goBack()
    await expect(page).toHaveURL(/\/$/)
  })

  test('a link to #featured-<slug> opens that detail, and Back or a hash change still work', async ({ page }) => {
    await page.goto('/preview/sidebar#featured-portfolio-rank')
    await expect(dialog(page)).toBeVisible()
    await expect(page.getByRole('dialog', { name: 'Portfolio Rank' })).toBeVisible()
    await expect(page.locator('html')).toHaveClass(/modal-open/)
    // Back closes it and stays on the page.
    await page.goBack()
    await expect(dialog(page)).toBeHidden()
    await expect(page).toHaveURL(/\/preview\/sidebar$/)
    await expect(page.getByRole('button', { name: 'Details of Portfolio Rank' })).toBeFocused()
    await expect(page.getByRole('button', { name: 'Details of Portfolio Rank' })).toBeInViewport()
    // A hash change opens one too, and Escape closes it.
    await page.evaluate(() => (window.location.hash = '#featured-openping'))
    await expect(dialog(page)).toHaveAttribute('data-featured-dialog', 'openping')
    await expect(dialog(page)).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(dialog(page)).toBeHidden()
    await expect(page).not.toHaveURL(/#featured-/)
  })

  test('previous and next move between the builds by button, arrow key and swipe, and Back still closes', async ({ page }) => {
    await page.goto('/preview/sidebar')
    await openDetail(page, 'OpenPing')
    const d = dialog(page)
    await d.getByRole('button', { name: 'Next: Portfolio Rank' }).click()
    await expect(d).toHaveAttribute('data-featured-dialog', 'portfolio-rank')
    await expect(page.getByRole('dialog', { name: 'Portfolio Rank' })).toBeVisible()
    await expect(page).toHaveURL(/#featured-portfolio-rank$/)
    await d.getByRole('button', { name: 'Previous: OpenPing' }).click()
    await expect(d).toHaveAttribute('data-featured-dialog', 'openping')
    await page.keyboard.press('ArrowRight')
    await expect(d).toHaveAttribute('data-featured-dialog', 'portfolio-rank')
    await page.keyboard.press('ArrowLeft')
    await expect(d).toHaveAttribute('data-featured-dialog', 'openping')
    await expect(page).toHaveURL(/#featured-openping$/)
    // A swipe left shows the next; a swipe right the previous; a short drag nothing.
    await swipe(page, -120)
    await expect(d).toHaveAttribute('data-featured-dialog', 'portfolio-rank')
    await swipe(page, 120)
    await expect(d).toHaveAttribute('data-featured-dialog', 'openping')
    await swipe(page, -20)
    await expect(d).toHaveAttribute('data-featured-dialog', 'openping')
    // Stepping replaced the entry: one Back closes it.
    await page.goBack()
    await expect(d).toBeHidden()
    await expect(page).toHaveURL(/\/preview\/sidebar$/)
  })

  test('on a phone it is a near full-height sheet with the primary action pinned to its foot', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/preview/sidebar')
    await openDetail(page, 'Portfolio Rank')
    const d = dialog(page)
    const box = (await d.boundingBox())!
    // The whole width (less a desktop browser's scrollbar gutter, which a phone has not).
    expect(box.width).toBeGreaterThanOrEqual(390 - 16)
    expect(box.x).toBe(0)
    expect(box.height).toBeGreaterThan(844 - 24)
    expect(box.y + box.height).toBeCloseTo(844, 0)
    const bar = d.locator('[data-detail-actions]')
    const primary = bar.getByRole('link', { name: BUILDS['portfolio-rank'].primary })
    await expect(primary).toBeInViewport({ ratio: 1 })
    // Close is in the bar, at thumb reach.
    await expect(bar.getByRole('button', { name: 'Close the Portfolio Rank details' })).toBeInViewport({ ratio: 1 })
    const before = (await primary.boundingBox())!
    // The body scrolls on its own; the bar stays put.
    await d.locator('[data-detail-body]').evaluate((el) => el.scrollTo(0, el.scrollHeight))
    await expect(d.getByRole('link', { name: 'Full story of Portfolio Rank' })).toBeInViewport()
    expect((await primary.boundingBox())!.y).toBe(before.y)
    await bar.getByRole('button', { name: 'Close the Portfolio Rank details' }).click()
    await expect(d).toBeHidden()
  })

  test('the page behind does not move when the scroll locks', async ({ page }) => {
    await page.goto('/preview/sidebar')
    const card = page.locator('#featured').getByRole('article', { name: 'OpenPing' })
    await card.scrollIntoViewIfNeeded()
    // Where the card sits and how wide it is, as seen: WebKit drops the root's scrollbar room once
    // the page is locked (lib/pageScrollLock.ts puts it back as the body's padding), so the root's
    // own width is not what a visitor sees there.
    const at = async () =>
      page.evaluate(() => {
        const box = document.querySelector('#featured-openping')!.getBoundingClientRect()
        return { y: Math.round(window.scrollY), x: Math.round(box.left), width: Math.round(box.width) }
      })
    const before = await at()
    await openDetail(page, 'OpenPing')
    expect(await at()).toEqual(before)
    await page.keyboard.press('Escape')
    await expect(dialog(page)).toBeHidden()
    expect(await at()).toEqual(before)
  })

  test('nothing spills out of the detail at 320 wide or 1024x600', async ({ page }) => {
    for (const [width, height] of [
      [320, 568],
      [1024, 600],
    ]) {
      await page.setViewportSize({ width, height })
      await page.goto('/preview/sidebar')
      for (const b of Object.values(BUILDS)) {
        await openDetail(page, b.title)
        const spill = await dialog(page).evaluate((d) => {
          const r = d.getBoundingClientRect()
          return [...d.querySelectorAll<HTMLElement>('*')]
            .filter((e) => !e.closest('.sr-only') && !e.classList.contains('sr-only') && e.getClientRects().length)
            .filter((e) => {
              const b = e.getBoundingClientRect()
              return b.width > 0 && (b.right > r.right + 1 || b.left < r.left - 1)
            })
            .map((e) => e.outerHTML.slice(0, 80))
        })
        expect(spill).toEqual([])
        // The title never runs under Star | GitHub.
        const title = (await dialog(page).locator('[data-title]').boundingBox())!
        const repo = (await dialog(page).locator('[data-header-repo]').boundingBox())!
        expect(title.x + title.width).toBeLessThanOrEqual(repo.x)
        await expect(dialog(page).locator('[data-detail-actions]').getByRole('link', { name: b.primary })).toBeInViewport({ ratio: 1 })
        await page.keyboard.press('Escape')
        await expect(dialog(page)).toBeHidden()
      }
    }
  })

  test('the live homepage has no detail view', async ({ page }) => {
    await page.goto('/#featured-openping')
    await expect(page.locator('#featured')).toBeVisible()
    await expect(page.locator('dialog[data-featured-dialog]')).toHaveCount(0)
    await expect(page.locator('[data-detail-open], [data-detail-cover], [data-featured-slim]')).toHaveCount(0)
    await expect(page.locator('#extensions [data-header-repo]')).toHaveCount(0)
  })
})

test.describe('with motion', () => {
  test.use({ contextOptions: { reducedMotion: 'no-preference' } })

  test('a card clip loads only once in view; an open detail plays its own and the cards rest', async ({ page }) => {
    await page.goto('/preview/sidebar')
    const card = page.locator('#featured').getByRole('article', { name: 'OpenPing' })
    // Far above the Lab, nothing has loaded.
    await expect(card.locator('video source')).toHaveCount(0)
    await card.scrollIntoViewIfNeeded()
    // OpenPing has the first turn: its clip loads and plays.
    await expect(card.locator('video source')).not.toHaveCount(0)
    await expect.poll(() => card.locator('video').evaluate((v: HTMLVideoElement) => !v.paused)).toBe(true)
    await openDetail(page, 'OpenPing')
    const d = dialog(page)
    // It rises in: a short transition, which reduced motion drops.
    expect(await d.evaluate((el) => getComputedStyle(el).transitionDuration.split(',').some((s) => parseFloat(s) > 0))).toBe(true)
    await expect.poll(() => d.locator('video').evaluate((v: HTMLVideoElement) => !v.paused && v.loop)).toBe(true)
    // Behind the modal, no card clip plays.
    for (const v of await page.locator('[data-featured-slim] video').all()) {
      await expect.poll(() => v.evaluate((el: HTMLVideoElement) => el.paused)).toBe(true)
    }
    await page.keyboard.press('Escape')
    await expect(d).toBeHidden()
    // Its card's clip has the turn again.
    await expect.poll(() => card.locator('video').evaluate((v: HTMLVideoElement) => !v.paused)).toBe(true)
  })
})
