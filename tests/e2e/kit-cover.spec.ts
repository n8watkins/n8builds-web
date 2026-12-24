import { expect, test, type Page } from '@playwright/test'
import { COVER_ART } from '../../components/kit-cover/cover'

// The component library's front door in the form of Manaburn's cover (owner, 2026-12-21).
const REPO = 'https://github.com/n8watkins/n8builds-web'
const pageLinks = (page: Page) => page.getByRole('navigation', { name: 'Kit pages' })
const smallPrint = (page: Page) => page.getByRole('navigation', { name: 'Privacy, terms and maker' })

test.describe('kit cover', () => {
  test('stands on its own, and every link goes where it says', async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
    await page.goto('/preview/kit')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('n8builds kit')
    await expect(page.getByRole('navigation')).toHaveCount(2)
    await expect(page.locator('[data-site-footer]')).toBeHidden()

    const hrefs = (nav: ReturnType<typeof pageLinks>) => nav.getByRole('link').evaluateAll((all) => all.map((a) => a.getAttribute('href')))
    expect(await hrefs(pageLinks(page))).toEqual([`${REPO}/blob/main/docs/design/DESIGN.md`, '/preview/wire', REPO])
    expect(await hrefs(smallPrint(page))).toEqual(['/privacy', '/preview/kit/terms', '/'])
    await expect(page.getByRole('link', { name: 'Components', exact: true })).toHaveAttribute('href', '/preview/components#lit-button')
    await expect(page.getByRole('link', { name: 'Motion', exact: true })).toHaveAttribute('href', '/preview/components#build-loop')
    for (const path of ['/preview/wire', '/privacy', '/preview/components']) expect((await page.request.get(path)).status(), path).toBe(200)

    const picture = page.locator('[data-cover-art] img')
    if (COVER_ART) await expect.poll(() => picture.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true)
    else await expect(picture).toHaveCount(0)
    expect(errors).toEqual([])
  })

  test('the logo may load before the cover has been measured', async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    // The logo arrives once the page runs, and every measurement a good while after it.
    await page.addInitScript(() => {
      const Real = window.ResizeObserver
      window.ResizeObserver = class extends Real {
        constructor(callback: ResizeObserverCallback) {
          super((entries, observer) => void setTimeout(() => callback(entries, observer), 3_000))
        }
      }
    })
    let logo = 0
    await page.route(/n8[^/]*\.(png|webp|svg|avif)|_next\/image/, async (route) => {
      logo++
      await new Promise((r) => setTimeout(r, 1_500))
      await route.continue()
    })
    await page.goto('/preview/kit')
    // A canvas is 300 wide until it is sized, after the first measurement.
    await expect.poll(() => page.locator('[data-cover-field] canvas').last().evaluate((c: HTMLCanvasElement) => c.width), { timeout: 15_000 }).not.toBe(300)
    expect(logo).toBeGreaterThan(0)
    expect(errors).toEqual([])
  })

  for (const [width, height] of [
    [390, 844],
    [320, 568],
    [667, 375],
    [820, 1180],
    [1366, 800],
    [1920, 1080],
  ]) {
    test(`is one screen at ${width}x${height}, with the links in their corners`, async ({ page }) => {
      await page.setViewportSize({ width, height })
      await page.goto('/preview/kit')
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      const over = await page.evaluate(() => {
        const { scrollWidth, scrollHeight } = document.documentElement
        return [scrollWidth - innerWidth, scrollHeight - innerHeight, document.body.scrollHeight - innerHeight]
      })
      expect(Math.max(...over)).toBeLessThanOrEqual(0)

      const top = (await pageLinks(page).boundingBox())!
      const bottom = (await smallPrint(page).boundingBox())!
      expect(top.x).toBeLessThanOrEqual(24)
      expect(top.y).toBeLessThanOrEqual(24)
      expect(width - (bottom.x + bottom.width)).toBeLessThanOrEqual(24)
      expect(height - (bottom.y + bottom.height)).toBeLessThanOrEqual(24)

      // Big enough to tap, inside the screen, and nothing over anything else.
      const boxes = await page
        .locator('[data-kit-cover] a, [data-kit-cover] h1, [data-kit-cover] main > p')
        .evaluateAll((all) => all.map((el) => ({ name: el.textContent, link: el.tagName === 'A', ...(el.getBoundingClientRect().toJSON() as DOMRect) })))
      expect(boxes).toHaveLength(10)
      for (const [i, a] of boxes.entries()) {
        if (a.link) expect(Math.min(a.width, a.height), `${a.name} is 44px`).toBeGreaterThanOrEqual(44)
        expect(a.left, `${a.name} is on the screen`).toBeGreaterThanOrEqual(0)
        expect(a.right, `${a.name} is on the screen`).toBeLessThanOrEqual(width)
        for (const b of boxes.slice(i + 1)) {
          const apart = a.right <= b.left + 0.5 || b.right <= a.left + 0.5 || a.bottom <= b.top + 0.5 || b.bottom <= a.top + 0.5
          expect(apart, `${a.name} and ${b.name} are apart`).toBe(true)
        }
      }
    })
  }

  for (const [width, height] of [
    [320, 640],
    [390, 844],
    [667, 375],
    [844, 390],
    [1366, 800],
  ]) {
    test(`the text reads over whatever lies behind it at ${width}x${height}, white included`, async ({ page }) => {
      // Still: the field's fade in must not lighten what is measured.
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await page.setViewportSize({ width, height })
      await page.goto('/preview/kit')
      const text = page.locator('[data-kit-cover] nav a, [data-kit-cover] main > p, [data-kit-cover] main a:last-child')
      const looks = await text.evaluateAll((all) =>
        all.map((el) => {
          const c = document.createElement('canvas').getContext('2d')!
          c.fillStyle = getComputedStyle(el).color
          c.fillRect(0, 0, 1, 1)
          const { x, y, width, height } = el.getBoundingClientRect()
          return { name: el.textContent, color: [...c.getImageData(0, 0, 1, 1).data], x, y, width, height }
        })
      )
      await page.addStyleTag({ content: '[data-cover-art]{background:#fff}[data-cover-art] picture,[data-kit-cover]>:not([data-cover-art],[data-cover-field]){visibility:hidden}[data-cover-field] canvas{background:#fff;opacity:1}' })
      const shot = (await page.screenshot({ scale: 'css' })).toString('base64')
      const contrasts = await page.evaluate(
        async ({ shot, looks }) => {
          const img = new Image()
          img.src = `data:image/png;base64,${shot}`
          await img.decode()
          const c = document.createElement('canvas')
          c.width = img.width
          c.height = img.height
          const ctx = c.getContext('2d')!
          ctx.drawImage(img, 0, 0)
          const light = (rgb: ArrayLike<number>) =>
            [0.2126, 0.7152, 0.0722].reduce((sum, w, i) => {
              const v = rgb[i] / 255
              return sum + w * (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
            }, 0)
          return looks.map(({ name, color, x, y, width, height }) => {
            const { data } = ctx.getImageData(x, y, width, height)
            let brightest = 0
            for (let i = 0; i < data.length; i += 4) brightest = Math.max(brightest, light(data.subarray(i, i + 3)))
            return { name, ratio: (light(color) + 0.05) / (brightest + 0.05) }
          })
        },
        { shot, looks }
      )
      expect(contrasts).toHaveLength(8)
      for (const { name, ratio } of contrasts) expect(ratio, `${name}`).toBeGreaterThanOrEqual(4.5)
    })
  }

  test.describe('the dots behind it', () => {
    test.skip(!!COVER_ART, 'a picture has taken their place')
    const field = (page: Page) => page.locator('[data-cover-field]')
    const show = (page: Page) => field(page).locator('canvas').last()
    const drawn = (page: Page) => show(page).evaluate((c: HTMLCanvasElement) => c.toDataURL())
    /** How many frames the page asks for in half a second. */
    const frames = (page: Page) =>
      page.evaluate(async () => {
        const ask = window.requestAnimationFrame
        let asked = 0
        window.requestAnimationFrame = (then) => (asked++, ask(then))
        await new Promise((done) => setTimeout(done, 500))
        window.requestAnimationFrame = ask
        return asked
      })

    test('move, are decoration only, and shift nothing', async ({ page }) => {
      // Without the web font: on a slow machine it lands after the first paint and the words settle by
      // a hair (0.01), which is the font's shift and not the dots' (CI, 2026-12-23).
      await page.route(/\.woff2?(\?|$)/, (route) => route.abort())
      await page.goto('/preview/kit')
      await expect(field(page)).toHaveAttribute('aria-hidden', 'true')
      const first = await drawn(page)
      await expect.poll(() => drawn(page)).not.toBe(first)
      const shift = await page.evaluate(
        () =>
          new Promise<number>((done) => {
            let sum = 0
            new PerformanceObserver((list) => {
              // From when the whole document is in: a first paint of half of it moves as the rest arrives.
              const whole = (performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming).domInteractive
              for (const e of list.getEntries()) if (e.startTime > whole) sum += (e as PerformanceEntry & { value: number }).value
            }).observe({ type: 'layout-shift', buffered: true })
            setTimeout(() => done(sum), 300)
          })
      )
      expect(shift).toBe(0)
      // Nothing of it is ever what a tap or a click lands on.
      const hit = await page.evaluate(() =>
        [0.1, 0.3, 0.5, 0.7, 0.9].flatMap((x) => [0.1, 0.3, 0.5, 0.7, 0.9].map((y) => !!document.elementFromPoint(x * innerWidth, y * innerHeight)?.closest('[data-cover-field]')))
      )
      expect(hit).not.toContain(true)
    })

    test('rest in a hidden tab and go on in a shown one', async ({ page }) => {
      await page.goto('/preview/kit')
      const turn = (hidden: boolean) =>
        page.evaluate((hidden) => {
          Object.defineProperty(document, 'hidden', { configurable: true, get: () => hidden })
          document.dispatchEvent(new Event('visibilitychange'))
        }, hidden)
      await expect.poll(() => frames(page)).toBeGreaterThan(0)
      await turn(true)
      await expect.poll(() => frames(page)).toBe(0)
      const held = await drawn(page)
      await turn(false)
      await expect.poll(() => drawn(page)).not.toBe(held)
    })

    test('stand still, as one picture, under reduced motion', async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await page.goto('/preview/kit')
      const blank = await page.evaluate(() => {
        const { width, height } = document.querySelector<HTMLCanvasElement>('[data-cover-field] canvas:last-of-type')!
        return Object.assign(document.createElement('canvas'), { width, height }).toDataURL()
      })
      await expect.poll(() => drawn(page)).not.toBe(blank)
      await expect.poll(() => frames(page)).toBe(0)
      const still = await drawn(page)
      await page.mouse.move(200, 600)
      await page.mouse.click(200, 600)
      await page.waitForTimeout(300)
      expect(await drawn(page)).toBe(still)
    })
  })

  test('the terms name the licenses, and the contact link opens the form in place', async ({ page }) => {
    await page.goto('/preview/kit')
    await smallPrint(page).getByRole('link', { name: 'Terms' }).click()
    await expect(page).toHaveURL(/\/preview\/kit\/terms$/)
    await expect(page.getByRole('heading', { level: 1, name: 'Terms' })).toBeVisible()
    await expect(page.locator('[data-site-footer]')).toBeHidden()
    await expect(page.locator(`main a[href="${REPO}/blob/main/LICENSE"]`)).toBeVisible()
    await expect(page.locator(`main a[href="${REPO}/blob/main/lib/manaburn/LICENSE"]`)).toBeVisible()
    await page.getByRole('link', { name: 'contact form' }).click()
    await expect(page.getByRole('dialog')).toBeVisible()
    await expect(page).toHaveURL(/\/preview\/kit\/terms#contact$/)
  })

  test('the rest of the site keeps its navbar and footer, also when reached from the cover', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByRole('navigation').first()).toBeVisible()
    await expect(page.locator('[data-site-footer]')).toBeVisible()
    await page.goto('/preview/kit')
    await smallPrint(page).getByRole('link', { name: 'By n8builds' }).click()
    await expect(page).toHaveURL(/\/$/)
    await expect(page.getByRole('navigation').first()).toBeVisible()
    await expect(page.locator('[data-site-footer]')).toBeVisible()
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).scrollbarGutter)).toBe('stable')
  })
})
