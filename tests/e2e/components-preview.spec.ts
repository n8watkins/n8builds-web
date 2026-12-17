import { expect, test } from '@playwright/test'

const route = '/preview/components'
const motionNames = ['Build loop', 'Section heading', 'Live dots', 'Tabs that play', 'Lit button', 'Tool card', 'Working icons']

test.describe('components preview', () => {
  test('is unlisted and switches one live demo at a time without scrolling', async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (error) => errors.push(error.message))
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.goto(route)
    const index = page.getByRole('navigation', { name: 'Component examples' })
    const title = page.locator('#example-title')
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
    await expect(index.getByRole('link')).toHaveText(['Tag pill', 'Text input', 'Text area', 'Section heading', 'Tabs that play', 'Lit button', 'Tool card', 'Working icons'])
    await expect(title).toHaveText('Tag pill')
    await expect(page.locator('[data-component]')).toHaveCount(1)
    const y = await page.evaluate(() => scrollY)
    await expect(page.locator('[data-tag-pill]')).toHaveCount(2)
    await index.getByRole('link', { name: 'Lit button', exact: true }).click()
    await expect(title).toHaveText('Lit button')
    await expect(page).toHaveURL(/#lit-button$/)
    await expect(page.locator('[data-live-dots]')).toHaveCount(0)
    expect(await page.evaluate(() => scrollY)).toBe(y)
    await page.getByRole('link', { name: 'Next example' }).click()
    await expect(title).toHaveText('Tool card')
    await page.goBack()
    await expect(title).toHaveText('Lit button')
    await page.reload()
    await expect(title).toHaveText('Lit button')
    expect(errors).toEqual([])
  })

  test('Motion opens Build Loop and keeps navigation in the Motion view', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.goto(route)
    const views = page.getByRole('navigation', { name: 'Library views' })
    await views.getByRole('link', { name: 'Motion' }).click()
    await expect(page).toHaveURL(/#motion-build-loop$/)
    await expect(views.getByRole('link', { name: 'Motion' })).toHaveAttribute('aria-current', 'true')
    await expect(page.getByRole('navigation', { name: 'Motion examples' }).getByRole('link')).toHaveText([
      ...motionNames, 'Hero grid', 'AI Kit dino', 'Build log card', 'Scroll reveal', 'Section navigation',
    ])
    await page.getByRole('link', { name: 'Next example' }).click()
    await expect(page).toHaveURL(/#motion-section-heading$/)
    await page.reload()
    await expect(page.locator('#example-title')).toHaveText('Section heading')
    await views.getByRole('link', { name: 'Components' }).click()
    await expect(page).toHaveURL(/#tag-pill$/)
  })

  test('the kit index can find a simple component', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.goto(route)
    const search = page.getByRole('searchbox', { name: 'Find an example' })
    await search.fill('text input')
    const index = page.getByRole('navigation', { name: 'Component examples' })
    await expect(index.getByRole('link')).toHaveText(['Text input'])
    await index.getByRole('link', { name: 'Text input' }).click()
    await page.getByRole('textbox', { name: 'Email', exact: true }).fill('hello@example.com')
    await expect(page.getByRole('textbox', { name: 'Email', exact: true })).toHaveValue('hello@example.com')
  })

  test('editable Build Loop plays and copies the actual edited sequence', async ({ page, context, browserName }) => {
    test.skip(browserName !== 'chromium', 'Clipboard permissions are exercised in Chromium')
    await context.grantPermissions(['clipboard-read', 'clipboard-write'])
    await page.setViewportSize({ width: 320, height: 720 })
    await page.goto(`${route}#motion-build-loop`)
    await expect(page.getByRole('combobox', { name: 'Browse motion' })).toHaveValue('build-loop')
    const frame = page.frameLocator('iframe[title="Animated Build Loop"]')
    const chips = frame.locator('.chip')
    await expect(chips).toHaveText(['prompt', 'build', 'ship', 'repeat'])
    expect(await chips.first().evaluate((el) => el.getAnimations().length)).toBeGreaterThan(0)
    await page.getByRole('button', { name: 'Add step' }).click()
    await page.getByRole('textbox', { name: 'Step 5' }).fill('Review <QA>')
    await page.getByRole('button', { name: 'Move step 5 up' }).click()
    await page.getByRole('button', { name: 'Remove step 1' }).click()
    await expect(chips).toHaveText(['build', 'ship', 'Review <QA>', 'repeat'])
    await page.getByRole('button', { name: 'Copy HTML' }).click()
    await expect(page.getByText('Copied to clipboard.')).toBeVisible()
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      await page.locator('iframe[title="Animated Build Loop"]').getAttribute('srcdoc')
    )
    const oldFrame = await page.locator('iframe[title="Animated Build Loop"]').elementHandle()
    await page.getByRole('button', { name: 'Replay', exact: true }).click()
    await expect.poll(() => oldFrame!.evaluate((node) => node.isConnected)).toBe(false)
    await expect(chips).toHaveText(['build', 'ship', 'Review <QA>', 'repeat'])
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await expect.poll(() => chips.first().evaluate((el) => el.getAnimations().length)).toBe(0)
    await page.getByRole('button', { name: 'Reset steps' }).click()
    await expect(chips).toHaveText(['prompt', 'build', 'ship', 'repeat'])
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
  })

  test('the scroll reveal and mobile navigation run in their stages', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.goto(`${route}#motion-scroll-reveal`)
    const reveal = page.getByRole('region', { name: 'Scroll reveal playground' })
    await reveal.evaluate((el) => { el.scrollTop = 275 })
    await expect(reveal.getByText('A section enters')).toHaveAttribute('data-revealed', '')
    await page.goto(`${route}#motion-section-nav`)
    const stage = page.locator('[data-component="section-nav"]')
    const sample = stage.getByRole('region', { name: 'Sample page' })
    await stage.getByRole('navigation').getByRole('link', { name: 'Build log', exact: true }).click()
    await expect(stage.getByRole('navigation').getByRole('link', { name: 'Build log', exact: true })).toHaveAttribute('aria-current', 'location')
    expect(await sample.evaluate((el) => el.scrollTop)).toBeGreaterThan(100)
    await page.setViewportSize({ width: 390, height: 844 })
    await stage.getByRole('button', { name: 'Sections' }).click()
    await expect(stage.getByRole('dialog', { name: 'Page sections' })).toBeVisible()
    await stage.getByRole('dialog').getByRole('link', { name: 'The Lab', exact: true }).click()
    await expect(stage.getByRole('dialog')).toHaveCount(0)
    await expect.poll(() => sample.evaluate((el) => el.scrollTop)).toBeGreaterThan(300)
    await expect(page).toHaveURL(/#motion-section-nav$/)
  })

  test('the Motion gallery mounts the actual hero grid, AI Kit and build log', async ({ page }) => {
    await page.goto(`${route}#motion-hero-grid`)
    await expect(page.locator('[data-hero-field] canvas[data-card-lights]')).toBeVisible()
    await page.goto(`${route}#motion-ai-kit-dino`)
    await expect(page.locator('[data-dino-panel] [data-marquee-row]')).toHaveCount(3)
    await expect(page.locator('[data-dino-stats]')).toHaveCount(0)
    await page.goto(`${route}#motion-build-log-card`)
    const date = page.getByRole('button', { name: /December 4: 4 changes/ })
    await date.focus()
    const readout = page.locator('[data-build-log-readout]')
    await expect(readout).toHaveText('Changes for 2026-12-04: 4')
    await date.press('Enter')
    await expect(readout).toBeFocused()
    await expect(readout).toHaveText('Changes for 2026-12-04: 4')
  })

  test('a direct link opens the same example on a phone', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto(`${route}#section-heading`)
    const picker = page.getByRole('combobox', { name: 'Browse components' })
    await expect(picker).toHaveValue('section-heading')
    await expect(page.getByRole('button', { name: 'Play again' })).toBeVisible()
    await picker.selectOption('working-icons')
    await expect(page.locator('#example-title')).toHaveText('Working icons')
    await expect(page).toHaveURL(/#working-icons$/)
  })

  test("a picked tab takes the frame and plays its icon; pressing it again plays it again", async ({ page }) => {
    await page.goto(`${route}#tabs-that-play`)
    const tabs = page.locator('[data-play-tabs]')
    const roof = tabs.getByRole('button', { name: 'Roofing' })
    await expect(tabs.locator('[data-frame]')).toHaveCount(1)
    await roof.click()
    await expect(roof).toHaveAttribute('aria-current', 'true')
    await expect(roof.locator('svg[data-playing]')).toHaveCount(1)
    await expect
      .poll(async () => {
        const [f, b] = await Promise.all([tabs.locator('[data-frame]').boundingBox(), roof.boundingBox()])
        return Math.abs(f!.x - b!.x) + Math.abs(f!.y - b!.y) + Math.abs(f!.width - b!.width)
      })
      .toBeLessThan(1.5)
    const before = await roof.locator('svg').elementHandle()
    await roof.click()
    await expect.poll(() => before!.evaluate((el) => el.isConnected)).toBe(false)
  })

  test("a tool card's light goes round, and its icon answers", async ({ page, isMobile }) => {
    await page.goto(`${route}#tool-card`)
    const card = page.locator('article#release-kit')
    await card.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
    if (!isMobile) await card.hover()
    await expect(card).toHaveAttribute('data-lit', '')
    const moving = await card.evaluate((el) => [getComputedStyle(el, '::before').animationName, getComputedStyle(el.querySelector('[data-tool-mark] svg')!).animationName])
    expect(moving).toEqual(['card-light', 'tag-swing'])
  })

  test('who is in the dots can be changed, and Manaburn is credited', async ({ page }) => {
    await page.goto(`${route}#motion-live-dots`)
    const dots = page.locator('[data-live-dots]')
    await expect(dots).toHaveAttribute('data-live-dots', 'dino')
    const painted = () =>
      dots.locator('canvas').last().evaluate((c: HTMLCanvasElement) => c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data.some((v, i) => i % 4 === 3 && v > 0))
    await dots.scrollIntoViewIfNeeded()
    for (const [name, key] of [['The n8 logo', 'logo'], ['The loose light', 'light'], ['The dino', 'dino']]) {
      await dots.getByRole('button', { name }).click()
      await expect(dots).toHaveAttribute('data-live-dots', key)
      await expect.poll(painted).toBe(true)
    }
    await expect(dots.getByRole('link', { name: /Manaburn/ })).toHaveAttribute('href', 'https://manaburn.mistystep.io/')
    await expect(dots.getByRole('link', { name: /Misty Step/ })).toHaveAttribute('href', 'https://mistystep.io/')
  })

  test('under reduced motion nothing plays, and the dots still show who is there', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto(`${route}#motion-live-dots`)
    const canvas = page.locator('[data-live-dots] canvas').last()
    const shot = () => canvas.evaluate((c: HTMLCanvasElement) => c.toDataURL())
    await canvas.scrollIntoViewIfNeeded()
    await expect.poll(async () => (await shot()).length).toBeGreaterThan(2000)
    const first = await shot()
    await page.waitForTimeout(400)
    expect(await shot()).toBe(first)
    await page.goto(`${route}#tabs-that-play`)
    const roof = page.locator('[data-play-tabs]').getByRole('button', { name: 'Roofing' })
    await roof.click()
    expect(await roof.locator('svg').evaluate((el) => el.getAnimations({ subtree: true }).length)).toBe(0)
  })

  for (const [width, height] of [
    [390, 844],
    [320, 568],
    [667, 375],
  ]) {
    test(`nothing runs off the side at ${width}x${height}`, async ({ page }) => {
      await page.setViewportSize({ width, height })
      for (const id of ['build-loop', 'section-heading', 'live-dots', 'tabs-that-play', 'lit-button', 'tool-card', 'working-icons']) {
        await page.goto(`${route}#${id}`)
        const stage = page.locator(`[data-component="${id}"]`)
        await expect(stage).toBeVisible()
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), id).toBeLessThanOrEqual(0)
        expect(await stage.evaluate((el) => el.scrollWidth - el.clientWidth), id).toBeLessThanOrEqual(1)
      }
    })
  }
})

test('the homepage preview has the picked effects, and the home page has none of them', async ({ page }) => {
  await page.goto('/preview/wire')
  await expect(page.locator('#now [data-play-tabs] button')).toHaveCount(4)
  await expect(page.locator('#notions [data-lit-button], [data-lit-button][href="/builds"]')).toHaveCount(2)
  await expect(page.locator('[data-site-footer] [data-live-dots="dino"]')).toHaveCount(1)
  await page.goto('/')
  await expect(page.locator('#home')).toBeVisible()
  await expect(page.locator('[data-play-tabs], [data-lit-button], [data-live-dots], [data-lit]')).toHaveCount(0)
})

test("on a phone, the page's floating buttons never cover the footer's switch or credit", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/preview/wire')
  const foot = page.locator('[data-footer-currents]')
  await expect(foot).toHaveCount(1)
  await page.evaluate(() => scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }))
  await expect(page.getByRole('button', { name: /to top/i })).toBeVisible()
  const covered = () =>
    foot.locator('button, a').evaluateAll((all) =>
      all
        .filter((el) => {
          const r = el.getBoundingClientRect()
          return [r.left + 2, r.right - 2].some((x) => !el.contains(document.elementFromPoint(x, r.top + r.height / 2)))
        })
        .map((el) => el.textContent),
    )
  await expect.poll(covered).toEqual([])
})
