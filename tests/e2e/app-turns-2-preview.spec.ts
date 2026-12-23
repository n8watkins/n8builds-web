import { expect, test, type Page } from '@playwright/test'
import { stubDemoPack } from './demo-pack'

// Round 2 of the app videos in turn, at /preview/app-turns-2 (owner, 2026-12-22: more space between the apps, a
// smaller Pulse, more commentary, and each app's interactive demo advertised). What the two rounds share is in
// app-turns-preview.spec.ts; this covers what rows change: the turn follows the view, the pause control sits with
// the playing app, the demo button, and the sizes.

const PATH = '/preview/app-turns-2'
const APPS = ['scribe', 'pulse', 'traybay'] as const
type App = (typeof APPS)[number]
const NAMES = { scribe: 'Scribe', pulse: 'Pulse', traybay: 'Traybay' } as const
/**
 * How far under the bars a demo may start: Scribe's "Try it" line sits over its demo, and its page's headline can lose a
 * line above it (52px) when its own font arrives after the landing.
 */
const NEAR = 140
/** Each clip's own shape, width over height. */
const SHAPE = { scribe: 1280 / 800, pulse: 1140 / 1860, traybay: 1140 / 1200 } as const

const card = (page: Page, app: App) => page.locator(`#tools-i-built [data-turn-app="${app}"]`)
const video = (page: Page, app: App) => card(page, app).locator('video')
const toggle = (page: Page, app: App) => card(page, app).locator('[data-app-turns-toggle]')
const tryIt = (page: Page, app: App) => card(page, app).getByRole('link', { name: `Try it in your browser: ${NAMES[app]}`, exact: true })
const center = (page: Page, app: App) => video(page, app).evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
const ready = (page: Page) => expect(page.getByRole('button', { name: 'Play the Scribe clip', exact: true })).toBeAttached({ timeout: 20_000 })

/** Which videos' pictures move, over a short look. */
const moving = (page: Page) =>
  page.evaluate(async () => {
    const videos = [...document.querySelectorAll<HTMLVideoElement>('#tools-i-built [data-app-clip] video')]
    const from = videos.map((v) => v.currentTime)
    await new Promise((r) => setTimeout(r, 300))
    return videos
      .filter((v, i) => !v.paused && v.currentTime > from[i])
      .map((v) => v.closest<HTMLElement>('[data-app-clip]')!.dataset.appClip)
      .join(' ')
  })
const expectPlaying = (page: Page, app: App | '') => expect.poll(() => moving(page), { timeout: 20_000, message: app || 'none' }).toBe(app)
const nearEnd = (page: Page, app: App) =>
  video(page, app).evaluate((v: HTMLVideoElement) => {
    v.currentTime = v.duration - 0.5
  })
/** Only the playing app shows the pause control. */
const expectPauseWith = async (page: Page, app: App) => {
  for (const other of APPS) {
    if (other === app) await expect(toggle(page, other)).toBeVisible()
    else await expect(toggle(page, other)).toBeHidden()
  }
}

for (const viewport of [
  { width: 390, height: 844 },
  { width: 768, height: 1024 },
  { width: 1440, height: 900 },
]) {
  test.describe(`app rows at ${viewport.width}px`, () => {
    test.use({ viewport, contextOptions: { reducedMotion: 'no-preference' } })

    test('the turn follows the view, down and back up, and so does the pause control', { tag: '@cross-browser' }, async ({ page }) => {
      test.setTimeout(120_000)
      await page.goto(PATH)
      await ready(page)
      for (const app of ['scribe', 'pulse', 'traybay', 'pulse', 'scribe'] as const) {
        await center(page, app)
        await expectPlaying(page, app)
        await expectPauseWith(page, app)
      }
    })

    for (const app of APPS) {
      test(`${NAMES[app]}'s demo button lands on its live demo, clear of the bars over it`, { tag: '@cross-browser' }, async ({ page }) => {
        test.setTimeout(60_000)
        if (app !== 'scribe') await stubDemoPack(page, app, { pulse: app === 'pulse' })
        await page.goto(PATH)
        await ready(page)
        // Scrolled to, the section rises 40px as it is revealed. A click in that moment can press the button and let go
        // beside it, which no browser follows, so wait until it stands still, as a visitor does.
        await center(page, app)
        await expect.poll(() => card(page, app).evaluate((el) => getComputedStyle(el.closest('.reveal') ?? el).transform)).toBe('none')
        await tryIt(page, app).click()
        // A page the server has not opened yet takes a few seconds on a busy machine.
        await expect(page).toHaveURL(new RegExp(`/builds/${app}#live-demo$`), { timeout: 20_000 })
        // The whole demo, from its own label down (Scribe's "Try it" line is over that), under whichever bar is the lowest.
        const spot = () =>
          page.evaluate(() => {
            const demo = document.querySelector('[data-build-demo]')
            if (!demo) return { gap: Infinity, over: Infinity }
            const bars = [...document.querySelectorAll('nav, [data-sticky-app-bar="shown"]')].map((b) => b.getBoundingClientRect()).filter((b) => b.top >= 0 && b.top < 80 && b.height > 0)
            const box = demo.getBoundingClientRect()
            return { gap: box.top - Math.max(...bars.map((b) => Math.min(b.bottom, 130))), over: box.bottom - window.innerHeight }
          })
        await expect.poll(async () => (await spot()).gap, { timeout: 15_000 }).toBeLessThan(NEAR)
        // Let the page's own rise finish before the last word.
        await page.waitForTimeout(1200)
        const { gap, over } = await spot()
        expect(gap, 'under the bars').toBeGreaterThanOrEqual(0)
        expect(gap, 'near the top').toBeLessThan(NEAR)
        expect(over, 'all on screen').toBeLessThanOrEqual(0)
      })
    }
  })
}

test.describe('app rows on a desktop', () => {
  test.use({ viewport: { width: 1440, height: 900 }, contextOptions: { reducedMotion: 'no-preference' } })

  test('an app alone on screen loops, and two on screen take turns', { tag: '@cross-browser' }, async ({ page }) => {
    test.setTimeout(120_000)
    await page.goto(PATH)
    await ready(page)
    // Pulse in the middle: the other two are off screen or nearly.
    await center(page, 'pulse')
    await expectPlaying(page, 'pulse')
    await nearEnd(page, 'pulse')
    await expect(page.locator('[data-app-turns="beat"]')).toBeAttached({ timeout: 20_000 })
    await expectPlaying(page, 'pulse')
    // The end of Pulse's window and all of Traybay's on one screen.
    await video(page, 'traybay').evaluate((el) => window.scrollBy({ top: el.getBoundingClientRect().bottom - window.innerHeight + 10, behavior: 'instant' }))
    await expectPlaying(page, 'traybay')
    await nearEnd(page, 'traybay')
    await expectPlaying(page, 'pulse')
    await nearEnd(page, 'pulse')
    await expectPlaying(page, 'traybay')
  })

  test('a pointer over an app that is barely on screen gives it no turn', async ({ page }) => {
    test.setTimeout(60_000)
    await page.goto(PATH)
    await ready(page)
    await center(page, 'scribe')
    await expectPlaying(page, 'scribe')
    // Only the top of Pulse's video is on screen.
    await video(page, 'pulse').evaluate((el) => window.scrollBy({ top: el.getBoundingClientRect().top - window.innerHeight + 150, behavior: 'instant' }))
    const box = (await video(page, 'pulse').boundingBox())!
    await page.mouse.move(box.x + 40, box.y + 40)
    await page.waitForTimeout(600)
    expect(await moving(page)).toBe('scribe')
  })

  test('pause holds the round wherever the page goes, and Play starts it from that app', { tag: '@cross-browser' }, async ({ page }) => {
    test.setTimeout(90_000)
    await page.goto(PATH)
    await ready(page)
    await center(page, 'scribe')
    await expectPlaying(page, 'scribe')
    await expect(page.locator('#desktop-apps').getByRole('button', { name: /pause/i })).toHaveCount(1)
    expect((await toggle(page, 'scribe').boundingBox())!.height).toBeGreaterThanOrEqual(44)
    await toggle(page, 'scribe').click()
    await expectPlaying(page, '')
    await center(page, 'pulse')
    await page.waitForTimeout(800)
    expect(await moving(page)).toBe('')
    for (const app of APPS) await expect(toggle(page, app)).toHaveAccessibleName('Play videos')
    await toggle(page, 'pulse').click()
    await expectPlaying(page, 'pulse')
    await expectPauseWith(page, 'pulse')
  })

  test('a clip that will not load is passed by', async ({ page }) => {
    test.setTimeout(90_000)
    await page.route(/\/builds\/pulse\/clip-app\.(webm|mp4)/, (route) => route.abort())
    await page.goto(PATH)
    await ready(page)
    // The end of Pulse's window and all of Traybay's: Pulse is next, but cannot play.
    await video(page, 'traybay').evaluate((el) => window.scrollBy({ top: el.getBoundingClientRect().bottom - window.innerHeight + 10, behavior: 'instant' }))
    await expectPlaying(page, 'traybay')
    await nearEnd(page, 'traybay')
    await expect(page.locator('[data-app-turns="beat"]')).toBeAttached({ timeout: 20_000 })
    await expectPlaying(page, 'traybay')
  })

  test('each app has its name, its words and two actions, the demo first', async ({ page }) => {
    await page.goto(PATH)
    const group = page.getByRole('group', { name: "Desktop apps I've built" })
    await expect(group.getByRole('heading', { level: 5 })).toHaveText(['Scribe', 'Pulse', 'Traybay'])
    for (const app of APPS) {
      const links = group.getByRole('article', { name: NAMES[app] }).getByRole('link')
      await expect(links).toHaveCount(2)
      await expect(links.nth(0)).toHaveAccessibleName(`Try it in your browser: ${NAMES[app]}`)
      await expect(links.nth(0)).toHaveAttribute('href', `/builds/${app}#live-demo`)
      await expect(links.nth(0)).toHaveAccessibleDescription(/in your browser, on sample data, with nothing to install/)
      await expect(links.nth(1)).toHaveAccessibleName('Download for Windows')
      await expect(links.nth(1)).toHaveAttribute('href', `/download/${app}`)
    }
  })
})

test.describe('app rows under reduced motion', () => {
  test.use({ viewport: { width: 1440, height: 900 }, contextOptions: { reducedMotion: 'reduce' } })

  test('stills only: no video is asked for, nothing is dimmed, no controls', { tag: '@cross-browser' }, async ({ page }) => {
    const fetched: string[] = []
    page.on('request', (r) => {
      if (/\/builds\/(scribe\/tour|(pulse|traybay)\/clip-app)\.(webm|mp4)/.test(r.url())) fetched.push(r.url())
    })
    await page.goto(PATH)
    for (const app of APPS) {
      await center(page, app)
      await expect.poll(() => card(page, app).locator('img[data-tour-poster]').evaluate((i: HTMLImageElement) => i.naturalWidth), { message: app }).toBeGreaterThan(0)
    }
    await page.waitForTimeout(500)
    expect(fetched).toEqual([])
    await expect(page.locator('#tools-i-built [data-resting]')).toHaveCount(0)
    await expect(page.locator('#desktop-apps').getByRole('button')).toHaveCount(0)
  })
})

for (const viewport of [
  { width: 390, height: 844 },
  { width: 600, height: 900 },
  { width: 640, height: 900 },
  { width: 768, height: 1024 },
  { width: 1024, height: 768 },
  { width: 1440, height: 900 },
  { width: 1920, height: 1080 },
]) {
  test.describe(`app rows' sizes at ${viewport.width}px`, () => {
    test.use({ viewport, contextOptions: { reducedMotion: 'reduce' } })

    test('room between the apps, windows at their own shape, and Pulse no larger than Scribe', async ({ page }) => {
      await page.goto(PATH)
      // The newsletter strip above gives its room back once it hears the switch is off: measure after that.
      await expect(page.locator('[data-newsletter="strip"]')).toHaveCount(0)
      // The page's own breakpoints: WebKit leaves the scrollbar out of the width it matches them against.
      const from = (width: number) => page.evaluate((w) => window.matchMedia(`(min-width: ${w}px)`).matches, width)
      const [beside, wide] = [await from(640), await from(1024)]
      const [scribe, pulse, traybay] = await Promise.all(APPS.map(async (app) => (await video(page, app).boundingBox())!))
      for (const [app, v] of [['scribe', scribe], ['pulse', pulse], ['traybay', traybay]] as const) {
        expect(Math.abs(v.width / v.height / SHAPE[app] - 1), app).toBeLessThan(0.01)
      }
      // One scale for the two windows that are 380px wide for real, and never far over it.
      expect(Math.abs(pulse.width - traybay.width)).toBeLessThanOrEqual(1)
      expect(pulse.width).toBeLessThanOrEqual(beside ? 380 : 280)
      expect(pulse.width).toBeLessThan(scribe.width)
      // Stacked, the two are narrower than the screen, so they sit in the middle of it.
      if (!beside) {
        for (const v of [pulse, traybay]) expect(Math.abs(v.x + v.width / 2 - (scribe.x + scribe.width / 2))).toBeLessThanOrEqual(1)
      }
      if (beside) expect(pulse.width * pulse.height).toBeLessThan(scribe.width * scribe.height)

      const rows = await Promise.all(APPS.map(async (app) => (await card(page, app).boundingBox())!))
      const room = wide ? 144 : beside ? 112 : 96
      for (const i of [0, 1]) expect(rows[i + 1].y - (rows[i].y + rows[i].height)).toBeGreaterThanOrEqual(room - 1)
      // Beside its words, each window is flush with one side of the section, changing sides.
      if (beside) {
        expect(Math.abs(pulse.x + pulse.width - (rows[1].x + rows[1].width))).toBeLessThanOrEqual(1)
        expect(Math.abs(traybay.x - rows[2].x)).toBeLessThanOrEqual(1)
      }
      const spills = await page.locator('#tools-i-built [data-app-words]').evaluateAll((els) =>
        els.flatMap((el) => [...el.querySelectorAll('a, p:not(.sr-only)')].filter((a) => a.getBoundingClientRect().right > el.getBoundingClientRect().right + 0.5).map((a) => a.textContent)),
      )
      expect(spills).toEqual([])
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(viewport.width)
    })
  })
}
