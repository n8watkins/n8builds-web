import { expect, test, type Page } from '@playwright/test'

// Scribe, Pulse and Traybay as videos of their own windows on the homepage, live since 2026-12-22 (owner,
// 2026-12-21, on Scribe's: "the entire component is the video ... I don't want extra space").
// /preview/app-tours-2, where he approved them, shows the live page.

const PATH = '/'
const APPS = ['scribe', 'pulse', 'traybay'] as const
type App = (typeof APPS)[number]
const NAMES = { scribe: 'Scribe', pulse: 'Pulse', traybay: 'Traybay' } as const
/** Each clip's own shape, width over height. */
const SHAPE = { scribe: 1280 / 800, pulse: 1140 / 1860, traybay: 1140 / 1200 } as const

const clip = (page: Page, app: App) => page.locator(`#tools-i-built [data-app-clip="${app}"]`)
const video = (page: Page, app: App) => clip(page, app).locator('video')
const box = async (page: Page, app: App) => (await video(page, app).boundingBox())!
const center = (page: Page, app: App) => video(page, app).evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
// What the visitor sees: the picture moving. `!paused` alone is not that (WebKit reports it unpaused before a frame).
const moving = (page: Page, app: App) =>
  video(page, app).evaluate(async (v: HTMLVideoElement) => {
    const from = v.currentTime
    await new Promise((r) => setTimeout(r, 300))
    return !v.paused && v.currentTime > from
  })

for (const viewport of [
  { width: 390, height: 844 },
  { width: 768, height: 1024 },
  { width: 1024, height: 768 },
  { width: 1440, height: 900 },
  { width: 1920, height: 1080 },
]) {
  test.describe(`app videos at ${viewport.width}px`, () => {
    test.use({ viewport, contextOptions: { reducedMotion: 'reduce' } })

    test('each video fills its frame at its own shape, and the block leaves no side short', async ({ page }) => {
      await page.goto(PATH)
      // The newsletter strip above gives its room back once it hears the switch is off: measure after that.
      await expect(page.locator('[data-newsletter="strip"]')).toHaveCount(0)
      // Scribe's buttons swap once the page learns the visitor's system; measure after that.
      await expect(page.locator('[data-clip-app="scribe"] [data-scribe-platform]')).toHaveAttribute('data-scribe-platform', /\w+/)
      for (const app of APPS) {
        const v = await box(page, app)
        const frame = (await clip(page, app).boundingBox())!
        // Its own shape (nothing cropped or letterboxed), edge to edge (Scribe's frame has a 1px hairline).
        expect(Math.abs(v.width / v.height / SHAPE[app] - 1), app).toBeLessThan(0.01)
        expect(frame.width - v.width, app).toBeLessThanOrEqual(2.5)
        expect(frame.height - v.height, app).toBeLessThanOrEqual(2.5)
      }
      const [scribe, pulse, traybay] = await Promise.all(APPS.map((app) => box(page, app)))
      const list = (await page.locator('[data-desktop-apps-clips]').boundingBox())!
      // The page's own answer: WebKit leaves its scrollbar out of the width, so at 1024 it is still on the narrower layout.
      const from = (width: number) => page.evaluate((w) => window.matchMedia(`(min-width: ${w}px)`).matches, width)
      if (!(await from(640))) {
        // Stacked, each the column's full width.
        for (const v of [scribe, pulse, traybay]) expect(list.width - v.width).toBeLessThanOrEqual(2.5)
        expect(pulse.y).toBeGreaterThan(scribe.y + scribe.height)
        expect(traybay.y).toBeGreaterThan(pulse.y + pulse.height)
      } else if (!(await from(1024))) {
        // Scribe across the top; the other two level under it, top and bottom.
        expect(list.width - scribe.width).toBeLessThanOrEqual(2.5)
        expect(Math.abs(pulse.y - traybay.y)).toBeLessThanOrEqual(1)
        expect(Math.abs(pulse.height - traybay.height)).toBeLessThanOrEqual(1.5)
        expect(pulse.width + traybay.width).toBeGreaterThan(list.width - 26)
      } else {
        // One block: Scribe and Pulse start level, and Traybay's clip ends where both button columns do.
        expect(Math.abs(scribe.y - pulse.y)).toBeLessThanOrEqual(1.5)
        const bottom = traybay.y + traybay.height
        expect(Math.abs(bottom - (list.y + list.height))).toBeLessThanOrEqual(3)
        for (const app of ['pulse', 'traybay'] as const) {
          const actions = (await page.locator(`[data-clip-app="${app}"] [data-app-actions]`).boundingBox())!
          expect(Math.abs(actions.y + actions.height - bottom), app).toBeLessThanOrEqual(3)
        }
      }
      // No button is wider than its column, and nothing spills past the page.
      const spills = await page.locator('[data-app-actions]').evaluateAll((els) =>
        els.flatMap((el) => [...el.querySelectorAll('a')].filter((a) => a.getBoundingClientRect().right > el.getBoundingClientRect().right + 0.5).map((a) => a.textContent)),
      )
      expect(spills).toEqual([])
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(viewport.width)
    })
  })
}

for (const viewport of [
  { width: 390, height: 844 },
  { width: 1440, height: 900 },
]) {
  test.describe(`app videos playing at ${viewport.width}px`, () => {
    test.use({ viewport, contextOptions: { reducedMotion: 'no-preference' } })

    test('they load nothing until near view, play muted on screen, move nothing and pause off it', async ({ page }) => {
      test.setTimeout(90_000)
      const fetched: string[] = []
      page.on('request', (r) => {
        if (/\/builds\/(scribe\/tour|(pulse|traybay)\/clip-app)\.(webm|mp4)/.test(r.url())) fetched.push(r.url())
      })
      await page.goto(PATH)
      for (const app of APPS) {
        await expect(video(page, app).locator('source')).toHaveCount(0)
        await expect(video(page, app)).toHaveAttribute('preload', 'none')
        await expect(video(page, app)).toHaveAttribute('aria-label', new RegExp(NAMES[app]))
        await expect(clip(page, app).locator('img[data-tour-poster]')).toHaveAttribute('loading', 'lazy')
        // Firefox has no playsInline property, so read the attribute iOS uses.
        expect(
          await video(page, app).evaluate((v: HTMLVideoElement) => ({ loop: v.loop, inline: v.hasAttribute('playsinline'), controls: v.controls })),
        ).toEqual({ loop: true, inline: true, controls: false })
      }
      expect(fetched).toEqual([])
      for (const app of APPS) {
        const before = await box(page, app)
        await center(page, app)
        // Both formats, WebM first, as Scribe's: the browser takes the first it can play.
        await expect(video(page, app).locator('source')).toHaveCount(2)
        await expect(video(page, app).locator('source').first()).toHaveAttribute('type', 'video/webm')
        await expect
          .poll(() => video(page, app).evaluate((v: HTMLVideoElement) => v.currentSrc))
          .toContain(app === 'scribe' ? '/builds/scribe/tour.' : `/builds/${app}/clip-app.`)
        await expect.poll(() => moving(page, app), { timeout: 20_000, message: app }).toBe(true)
        expect(await video(page, app).evaluate((v: HTMLVideoElement) => v.muted)).toBe(true)
        // The file is the frame's shape, so starting it neither crops nor moves anything.
        const file = await video(page, app).evaluate((v: HTMLVideoElement) => v.videoWidth / v.videoHeight)
        expect(Math.abs(file / SHAPE[app] - 1), app).toBeLessThan(0.01)
        const after = await box(page, app)
        // Browsers round a scrolled box's edges by a hair.
        expect(Math.abs(after.width - before.width), app).toBeLessThan(0.1)
        expect(Math.abs(after.height - before.height), app).toBeLessThan(0.1)
        await expect(page.getByRole('button', { name: `Pause the ${NAMES[app]} clip` })).toBeVisible()
        await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
        await expect.poll(() => video(page, app).evaluate((v: HTMLVideoElement) => v.paused), { message: app }).toBe(true)
      }
    })
  })
}

test.describe('app videos under reduced motion', () => {
  test.use({ viewport: { width: 1440, height: 900 }, contextOptions: { reducedMotion: 'reduce' } })

  test('each stays on its poster and loads no video', async ({ page }) => {
    await page.goto(PATH)
    for (const app of APPS) {
      await center(page, app)
      const poster = clip(page, app).locator('img[data-tour-poster]')
      await expect(poster).toHaveAttribute('src', new RegExp(`${app}(%2F|/)${app === 'scribe' ? 'tour' : 'clip-app'}-poster\\.webp`))
      await expect.poll(() => poster.evaluate((i: HTMLImageElement) => i.naturalWidth), { message: app }).toBeGreaterThan(0)
      await page.waitForTimeout(500)
      await expect(video(page, app).locator('source')).toHaveCount(0)
      expect(await video(page, app).evaluate((v: HTMLVideoElement) => v.paused)).toBe(true)
    }
  })
})

test.describe('the app videos on a desktop', () => {
  test.use({ viewport: { width: 1440, height: 900 } })

  test('each app keeps its name, download, story and repo', async ({ page }) => {
    await page.goto(PATH)
    const group = page.locator('#tools-i-built').getByRole('group', { name: "Desktop apps I've built" })
    await expect(group.getByRole('heading', { level: 5 })).toHaveText(['Scribe', 'Pulse', 'Traybay'])
    for (const app of APPS) {
      const card = group.getByRole('article', { name: NAMES[app] })
      await expect(card.getByRole('link', { name: 'Download for Windows', exact: true })).toHaveAttribute('href', `/download/${app}`)
      await expect(card.getByRole('link', { name: `Full story of ${NAMES[app]}`, exact: true })).toHaveAttribute('href', `/builds/${app}`)
      await expect(card.getByRole('link', { name: new RegExp(`^${NAMES[app]} on GitHub`) })).toHaveAttribute('href', `https://github.com/n8watkins/${app}`)
    }
  })

  test('the pause button stops a clip and starts it again', { tag: ['@cross-browser', '@smoke'] }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.goto(PATH)
    await center(page, 'scribe')
    await expect.poll(() => moving(page, 'scribe'), { timeout: 20_000 }).toBe(true)
    await page.getByRole('button', { name: 'Pause the Scribe clip' }).click()
    await expect.poll(() => moving(page, 'scribe')).toBe(false)
    await page.getByRole('button', { name: 'Play the Scribe clip' }).click()
    await expect.poll(() => moving(page, 'scribe')).toBe(true)
  })

  test('the round he approved still answers, unlisted; the earlier looks are gone from the live page', async ({ page }) => {
    await page.goto('/preview/app-tours-2')
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
    await expect(page.locator('#tools-i-built [data-app-clip]')).toHaveCount(3)
    await page.goto(PATH)
    await expect(page.locator('#tools-i-built [data-app-clip]')).toHaveCount(3)
    await expect(page.locator('#tools-i-built :is([data-desktop-build], [data-app-tour])')).toHaveCount(0)
  })
})
