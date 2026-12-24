import { expect, test, type Page } from '@playwright/test'
import { stubDemoPack } from './demo-pack'
import { homeSettled } from './home-settled'

// Scribe, Pulse and Traybay on the homepage: a row for each, its video taking its turn, its words and its three
// buttons (owner, 2026-12-22, over five rounds; live since 2026-12-23).

const PATH = '/'
const APPS = ['scribe', 'pulse', 'traybay'] as const
type App = (typeof APPS)[number]
const NAMES = { scribe: 'Scribe', pulse: 'Pulse', traybay: 'Traybay' } as const
/** Each clip's own shape, width over height. */
const SHAPE = { scribe: 1280 / 800, pulse: 1140 / 1860, traybay: 1140 / 1200 } as const
const CLIP_FILE = /\/builds\/(scribe\/tour|(pulse|traybay)\/clip-app(-phone)?)\.(webm|mp4)/
/**
 * How far under the bars a demo may start: Scribe's "Try it" line sits over its demo, and its page's headline can lose a
 * line above it (52px) when its own font arrives after the landing.
 */
const NEAR = 140

const card = (page: Page, app: App) => page.locator(`#tools-i-built [data-turn-app="${app}"]`)
const clip = (page: Page, app: App) => page.locator(`#tools-i-built [data-app-clip="${app}"]`)
const video = (page: Page, app: App) => clip(page, app).locator('video')
const toggle = (page: Page, app: App) => card(page, app).locator('[data-app-turns-toggle]')
const playButton = (page: Page, app: App) => page.getByRole('button', { name: `Play the ${NAMES[app]} clip`, exact: true })
const tryIt = (page: Page, app: App) => card(page, app).getByRole('link', { name: `Try it in your browser: ${NAMES[app]}`, exact: true })
const center = (page: Page, app: App) => video(page, app).evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
const toTop = (page: Page) => page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
const ready = async (page: Page) => {
  await homeSettled(page)
  await expect(playButton(page, 'scribe')).toBeAttached({ timeout: 20_000 })
}

/** Which videos' pictures move, over a short look. `!paused` alone is not that (WebKit reports it unpaused before a frame). */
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
/** Jumps to just before the clip's end, so a round takes seconds, not over a minute. */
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

  test('they load nothing until near view, then play muted, one at a time, at their own shape', { tag: '@cross-browser' }, async ({ page }) => {
    test.setTimeout(90_000)
    const fetched: string[] = []
    page.on('request', (r) => {
      if (CLIP_FILE.test(r.url())) fetched.push(r.url())
    })
    await page.goto(PATH)
    await ready(page)
    for (const app of APPS) {
      await expect(video(page, app).locator('source')).toHaveCount(0)
      await expect(video(page, app)).toHaveAttribute('preload', 'none')
      await expect(video(page, app)).toHaveAttribute('aria-label', new RegExp(NAMES[app]))
      await expect(clip(page, app).locator('img[data-tour-poster]')).toHaveAttribute('loading', 'lazy')
      // Firefox has no playsInline property, so read the attribute iOS uses.
      expect(
        await video(page, app).evaluate((v: HTMLVideoElement) => ({ loop: v.loop, inline: v.hasAttribute('playsinline'), controls: v.controls })),
      ).toEqual({ loop: false, inline: true, controls: false })
    }
    expect(fetched).toEqual([])
    for (const app of APPS) {
      const before = (await video(page, app).boundingBox())!
      await center(page, app)
      // Both formats, WebM first: the browser takes the first it can play. The phone's file is offered only to one.
      await expect(video(page, app).locator('source:not([media])')).toHaveCount(2)
      await expect(video(page, app).locator('source:not([media])').first()).toHaveAttribute('type', 'video/webm')
      await expectPlaying(page, app)
      expect(await video(page, app).evaluate((v: HTMLVideoElement) => v.muted)).toBe(true)
      // The file is the frame's shape, so starting it neither crops nor moves anything.
      expect(await video(page, app).evaluate((v: HTMLVideoElement) => v.currentSrc), app).not.toContain('-phone')
      const file = await video(page, app).evaluate((v: HTMLVideoElement) => v.videoWidth / v.videoHeight)
      expect(Math.abs(file / SHAPE[app] - 1), app).toBeLessThan(0.01)
      const after = (await video(page, app).boundingBox())!
      // Browsers round a scrolled box's edges by a hair.
      expect(Math.abs(after.width - before.width), app).toBeLessThan(0.1)
      expect(Math.abs(after.height - before.height), app).toBeLessThan(0.1)
    }
  })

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

  test('pointing, clicking and keyboard focus give the turn', { tag: '@cross-browser' }, async ({ page, isMobile }) => {
    test.setTimeout(120_000)
    await page.goto(PATH)
    await ready(page)
    await video(page, 'traybay').evaluate((el) => window.scrollBy({ top: el.getBoundingClientRect().bottom - window.innerHeight + 10, behavior: 'instant' }))
    await expectPlaying(page, 'traybay')
    // A pointer passing over another: in and out again within one task.
    await card(page, 'pulse').evaluate((el) => {
      const send = (type: string) => el.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerType: 'mouse', relatedTarget: document.body }))
      send('pointerover')
      send('pointerout')
    })
    await page.waitForTimeout(500)
    expect(await moving(page)).toBe('traybay')

    await playButton(page, 'traybay').click()
    await expectPlaying(page, 'traybay')
    // Safari's Tab skips links unless asked, so a Tab makes the keyboard the one in use and focus is then moved.
    await page.keyboard.press('Tab')
    await playButton(page, 'pulse').focus()
    await expectPlaying(page, 'pulse')
    await expect(playButton(page, 'pulse')).toHaveAttribute('aria-current', 'true')
    if (!isMobile) {
      // The click above left the pointer on this clip, and one that never left it cannot arrive (Firefox).
      await page.mouse.move(2, 2)
      await clip(page, 'traybay').hover()
      await expectPlaying(page, 'traybay')
    }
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

  test('pause holds the round wherever the page goes, and Play starts it from that app', { tag: ['@cross-browser', '@smoke'] }, async ({ page }) => {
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

  test('it stops off screen and in a background tab', { tag: '@cross-browser' }, async ({ page }) => {
    test.setTimeout(90_000)
    await page.goto(PATH)
    await ready(page)
    await center(page, 'scribe')
    await expectPlaying(page, 'scribe')
    await toTop(page)
    await expectPlaying(page, '')
    await center(page, 'scribe')
    await expectPlaying(page, 'scribe')
    const hide = (state: string) =>
      page.evaluate((value) => {
        Object.defineProperty(document, 'visibilityState', { configurable: true, value })
        document.dispatchEvent(new Event('visibilitychange'))
      }, state)
    await hide('hidden')
    await expectPlaying(page, '')
    await hide('visible')
    await expectPlaying(page, 'scribe')
  })

  test('a clip that will not load is passed by', async ({ page }) => {
    test.setTimeout(90_000)
    await page.route(/\/builds\/pulse\/clip-app(-phone)?\.(webm|mp4)/, (route) => route.abort())
    await page.goto(PATH)
    await ready(page)
    // The end of Pulse's window and all of Traybay's: Pulse is next, but cannot play.
    await video(page, 'traybay').evaluate((el) => window.scrollBy({ top: el.getBoundingClientRect().bottom - window.innerHeight + 10, behavior: 'instant' }))
    await expectPlaying(page, 'traybay')
    await nearEnd(page, 'traybay')
    await expect(page.locator('[data-app-turns="beat"]')).toBeAttached({ timeout: 20_000 })
    await expectPlaying(page, 'traybay')
  })

  test('where the browser refuses autoplay, the stills stay and Play starts the round', async ({ page }) => {
    test.setTimeout(90_000)
    await page.addInitScript(() => {
      // Allowed from the visitor's first click on, as browsers have it. (navigator.userActivation won't do:
      // Playwright's own page.evaluate counts as a gesture.)
      let clicked = false
      window.addEventListener('click', (e) => (clicked ||= e.isTrusted), true)
      const play = HTMLMediaElement.prototype.play
      HTMLMediaElement.prototype.play = function () {
        return clicked ? play.call(this) : Promise.reject(new DOMException('refused', 'NotAllowedError'))
      }
    })
    // All three fail to start, so the round gives up once each has had its turn.
    await page.goto(PATH)
    await ready(page)
    for (const app of APPS) {
      await center(page, app)
      await page.waitForTimeout(2500)
    }
    await expect(toggle(page, 'traybay')).toHaveAccessibleName('Play videos', { timeout: 30_000 })
    await expect(page.locator('#tools-i-built [data-resting]')).toHaveCount(0)
    await toggle(page, 'traybay').click()
    await expectPlaying(page, 'traybay')
  })
})

test.describe('app rows on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, contextOptions: { reducedMotion: 'no-preference' } })

  test("each app plays its phone file, never the bigger WebM", { tag: '@cross-browser' }, async ({ page }) => {
    test.setTimeout(90_000)
    await page.goto(PATH)
    await ready(page)
    for (const [app, file, width] of [
      ['scribe', '/builds/scribe/tour.mp4', 1280],
      ['pulse', '/builds/pulse/clip-app-phone.mp4', 874],
      ['traybay', '/builds/traybay/clip-app-phone.mp4', 874],
    ] as const) {
      await center(page, app)
      await expectPlaying(page, app)
      // By its path: a browser with no H.264 falls back to the WebM, and every browser the suite runs has it.
      expect(await video(page, app).evaluate((v: HTMLVideoElement) => [new URL(v.currentSrc).pathname, v.videoWidth]), app).toEqual([file, width])
    }
  })

  test('the app in the middle of the screen has the turn, loops while it stays, and a tap takes it', { tag: '@cross-browser' }, async ({ page }) => {
    test.setTimeout(120_000)
    await page.goto(PATH)
    await ready(page)
    for (const app of ['scribe', 'pulse', 'traybay', 'pulse'] as const) {
      await center(page, app)
      await expectPlaying(page, app)
    }
    await nearEnd(page, 'pulse')
    await expect(page.locator('[data-app-turns="beat"]')).toBeAttached({ timeout: 20_000 })
    await expectPlaying(page, 'pulse')
    await toTop(page)
    await expectPlaying(page, '')
  })
})

test.describe('app rows under reduced motion', () => {
  test.use({ viewport: { width: 1440, height: 900 }, contextOptions: { reducedMotion: 'reduce' } })

  test('stills only: no video is asked for, nothing is dimmed, no controls', { tag: '@cross-browser' }, async ({ page }) => {
    const fetched: string[] = []
    page.on('request', (r) => {
      if (CLIP_FILE.test(r.url())) fetched.push(r.url())
    })
    await page.goto(PATH)
    for (const app of APPS) {
      await center(page, app)
      const poster = clip(page, app).locator('img[data-tour-poster]')
      await expect(poster).toHaveAttribute('src', new RegExp(`${app}(%2F|/)${app === 'scribe' ? 'tour' : 'clip-app'}-poster\\.webp`))
      await expect.poll(() => poster.evaluate((i: HTMLImageElement) => i.naturalWidth), { message: app }).toBeGreaterThan(0)
    }
    await page.waitForTimeout(500)
    expect(fetched).toEqual([])
    await expect(page.locator('#tools-i-built [data-resting]')).toHaveCount(0)
    await expect(page.locator('#desktop-apps').getByRole('button')).toHaveCount(0)
  })
})

test('each app has short words, then the demo, the download and a star on GitHub', { tag: '@cross-browser' }, async ({ page }) => {
  const early: string[] = []
  page.on('request', (r) => {
    if (r.url().includes('/download/')) early.push(r.url())
  })
  await page.goto(PATH)
  const group = page.locator('#tools-i-built').getByRole('group', { name: "Desktop apps I've built" })
  await expect(group.getByRole('heading', { level: 5 })).toHaveText(['Scribe', 'Pulse', 'Traybay'])
  for (const app of APPS) {
    const article = group.getByRole('article', { name: NAMES[app] })
    await article.scrollIntoViewIfNeeded()
    const words = await article.locator('[data-app-words] p:not(.sr-only)').allTextContents()
    expect(words).toHaveLength(2)
    expect(words.join(' ').split(/\s+/).length, `${app}'s words`).toBeLessThanOrEqual(40)

    const links = article.getByRole('link')
    await expect(links).toHaveCount(3)
    await expect(links.nth(0)).toHaveAccessibleName(`Try it in your browser: ${NAMES[app]}`)
    await expect(links.nth(0)).toHaveAttribute('href', `/builds/${app}#live-demo`)
    await expect(links.nth(0)).toHaveAttribute('data-kind', 'primary')
    // The light goes round the demo's button alone.
    await expect(links.nth(0).locator('[data-light]')).toBeAttached()
    await expect(article.locator('[data-light]')).toHaveCount(1)
    await expect(links.nth(1)).toHaveAccessibleName(`Download ${NAMES[app]} for Windows`)
    await expect(links.nth(1)).toHaveAccessibleDescription(/Windows/)
    await expect(links.nth(1)).toHaveAttribute('href', `/download/${app}`)
    await expect(links.nth(2)).toHaveAccessibleName(new RegExp(`^Star( 1\\.2k)? ${NAMES[app]} on GitHub \\(opens in a new tab\\)$`))
    await expect(links.nth(2)).toHaveAttribute('href', `https://github.com/n8watkins/${app}`)
    await expect(links.nth(2)).toHaveAttribute('target', '_blank')
  }
  // The tests' star counts: Scribe has one to show, Pulse none, and Traybay's 3 are too few to show.
  await expect(group.getByRole('link', { name: /^Star 1\.2k Scribe/ })).toHaveText('Star 1.2k')
  await expect(group.getByRole('link', { name: /^Star Pulse/ })).toHaveText('Star')
  await expect(group.getByRole('link', { name: /^Star Traybay/ })).toHaveText('Star')
  // A preload of a download would count as one.
  expect(early).toEqual([])
})

for (const width of [320, 390, 640, 768, 1024, 1440, 1920]) {
  test.describe(`app rows' sizes at ${width}px`, () => {
    test.use({ viewport: { width, height: 900 }, contextOptions: { reducedMotion: 'reduce' } })

    test('room between the apps, windows at their own shape, and buttons that fit', async ({ page }) => {
      await page.goto(PATH)
      // No play button to wait for: nothing plays under reduced motion.
      await homeSettled(page)
      // The page's own breakpoints: WebKit leaves the scrollbar out of the width it matches them against.
      const from = (w: number) => page.evaluate((min) => window.matchMedia(`(min-width: ${min}px)`).matches, w)
      const [beside, wide] = [await from(640), await from(1024)]
      const [scribe, pulse, traybay] = await Promise.all(APPS.map(async (app) => (await video(page, app).boundingBox())!))
      for (const [app, v] of [['scribe', scribe], ['pulse', pulse], ['traybay', traybay]] as const) {
        expect(Math.abs(v.width / v.height / SHAPE[app] - 1), app).toBeLessThan(0.01)
      }
      // One scale for the two windows that are 380px wide for real, and never far over it.
      expect(Math.abs(pulse.width - traybay.width)).toBeLessThanOrEqual(1)
      expect(pulse.width).toBeLessThanOrEqual(beside ? 380 : 280)
      // On the narrowest phone both take the whole width, Scribe's inside its frame's hairline.
      expect(pulse.width).toBeLessThanOrEqual(scribe.width + 2.5)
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

      for (const app of APPS) {
        const row = card(page, app).locator('[data-app-actions]')
        const space = (await row.boundingBox())!
        const [demo, download, star] = await row.locator('a').evaluateAll((els) =>
          els.map((el) => {
            const { x, y, width: w, height } = el.getBoundingClientRect()
            const label = el.querySelector('[data-shown]')!.getBoundingClientRect()
            return { x, y, right: x + w, height, spare: Math.min(label.left - x, x + w - label.right), is: `"${el.textContent}" ${label.width} wide in ${w}` }
          }),
        )
        for (const b of [demo, download, star]) {
          expect(b.height, app).toBeGreaterThanOrEqual(44)
          expect(b.spare, `${app}: the label is centered clear of its button's sides, ${b.is}`).toBeGreaterThanOrEqual(8)
          expect(b.right).toBeLessThanOrEqual(space.x + space.width + 0.5)
        }
        expect(Math.abs(download.y - star.y)).toBeLessThan(1)
        // On its own line, the demo's button is as wide as the two under it.
        if (Math.abs(demo.y - download.y) > 1) {
          expect(Math.abs(demo.x - download.x)).toBeLessThan(1)
          expect(Math.abs(demo.right - star.right)).toBeLessThan(1)
        }
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
    })
  })
}

test('the earlier looks are gone', async ({ page }) => {
  await page.goto(PATH)
  await expect(page.locator('#tools-i-built [data-app-clip]')).toHaveCount(3)
  await expect(page.locator('#tools-i-built :is([data-desktop-build], [data-app-tour])')).toHaveCount(0)
  for (const gone of ['app-tours', 'app-tours-2', 'app-turns', 'app-turns-2', 'app-turns-3']) {
    expect((await page.request.get(`/preview/${gone}`)).status(), gone).toBe(404)
  }
})
