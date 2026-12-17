import { expect, test } from '@playwright/test'

const route = '/preview/components'
const names = ['Build loop', 'Section heading', 'Live dots', 'Tabs that play', 'Lit button', 'Tool card', 'Working icons']

test.describe('components preview', () => {
  test('is unlisted and switches one live demo at a time without scrolling', async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (error) => errors.push(error.message))
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.goto(route)
    const index = page.getByRole('navigation', { name: 'Component examples' })
    const title = page.locator('#example-title')
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
    await expect(index.getByRole('link')).toHaveText(names)
    await expect(title).toHaveText('Live dots')
    await expect(page.locator('[data-component]')).toHaveCount(1)
    const y = await page.evaluate(() => scrollY)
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
    await page.goto('/preview/components')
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
    await page.goto('/preview/components')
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
