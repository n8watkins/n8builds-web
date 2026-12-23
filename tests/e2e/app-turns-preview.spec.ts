import { expect, test, type Page } from '@playwright/test'

// Scribe, Pulse and Traybay with more room and one video playing at a time, previewed at /preview/app-turns
// (owner, 2026-12-22: "extra room and then having the video play one at a time"). The live / keeps all three
// playing (home-app-videos.spec.ts).

const PATH = '/preview/app-turns'
const APPS = ['scribe', 'pulse', 'traybay'] as const
type App = (typeof APPS)[number]
const NAMES = { scribe: 'Scribe', pulse: 'Pulse', traybay: 'Traybay' } as const
/** Each clip's own shape, width over height. */
const SHAPE = { scribe: 1280 / 800, pulse: 1140 / 1860, traybay: 1140 / 1200 } as const
const CLIP_FILE = /\/builds\/(scribe\/tour|(pulse|traybay)\/clip-app)\.(webm|mp4)/

const clip = (page: Page, app: App) => page.locator(`#tools-i-built [data-app-clip="${app}"]`)
const video = (page: Page, app: App) => clip(page, app).locator('video')
const card = (page: Page, app: App) => page.locator(`#tools-i-built [data-turn-app="${app}"]`)
const playButton = (page: Page, app: App) => page.getByRole('button', { name: `Play the ${NAMES[app]} clip`, exact: true })
const toggle = (page: Page) => page.locator('[data-app-turns-toggle]')
const center = (page: Page, app: App) => video(page, app).evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
const toTop = (page: Page) => page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))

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

/** Watches every frame from here on: the most videos ever unpaused at once, and the turns in order, with the beats between them. */
const watch = (page: Page) =>
  page.evaluate(() => {
    const seen = { most: 0, turns: [] as string[] }
    Object.assign(window, { seen })
    const look = () => {
      const on = [...document.querySelectorAll<HTMLVideoElement>('#tools-i-built [data-app-clip] video')].filter((v) => !v.paused && !v.ended)
      seen.most = Math.max(seen.most, on.length)
      const beat = document.querySelector('[data-app-turns="beat"]')
      const app = beat ? 'beat' : on[0]?.closest<HTMLElement>('[data-app-clip]')!.dataset.appClip
      if (app && seen.turns.at(-1) !== app) seen.turns.push(app)
      requestAnimationFrame(look)
    }
    look()
  })
const watched = (page: Page) => page.evaluate(() => (window as unknown as { seen: { most: number; turns: string[] } }).seen)

test.describe('app videos in turn on a desktop', () => {
  test.use({ viewport: { width: 1440, height: 900 }, contextOptions: { reducedMotion: 'no-preference' } })

  test('nothing loads until near view, then they play in order, one at a time, round and round', { tag: '@cross-browser' }, async ({ page }) => {
    test.setTimeout(120_000)
    const fetched: string[] = []
    page.on('request', (r) => {
      if (CLIP_FILE.test(r.url())) fetched.push(r.url())
    })
    await page.goto(PATH)
    await expect(toggle(page)).toHaveText('Pause videos')
    for (const app of APPS) await expect(video(page, app).locator('source')).toHaveCount(0)
    expect(fetched).toEqual([])

    await watch(page)
    await center(page, 'pulse')
    for (const app of [...APPS, 'scribe'] as const) {
      await expectPlaying(page, app)
      // The other two rest on their stills, dimmed; the one playing is not.
      for (const other of APPS) {
        if (other === app) await expect(clip(page, other)).not.toHaveAttribute('data-resting')
        else {
          await expect(clip(page, other)).toHaveAttribute('data-resting')
          await expect(video(page, other)).toHaveCSS('opacity', '0')
        }
      }
      await nearEnd(page, app)
    }
    const { most, turns } = await watched(page)
    expect(most).toBe(1)
    // Between two, everything holds still for a beat.
    expect(turns.slice(0, 7)).toEqual(['scribe', 'beat', 'pulse', 'beat', 'traybay', 'beat', 'scribe'])
  })

  test('pointing, clicking and keyboard focus give the turn, and the round goes on from there', { tag: '@cross-browser' }, async ({ page, isMobile }) => {
    test.setTimeout(120_000)
    await page.goto(PATH)
    await expect(toggle(page)).toBeVisible()
    await watch(page)
    await center(page, 'pulse')
    await expectPlaying(page, 'scribe')
    // Measured within the section, as a click may scroll the page.
    const layout = () =>
      page.locator('[data-app-turns-list]').evaluate((list) =>
        [...list.querySelectorAll('[data-app-clip], [data-app-actions]')].map((el) => {
          const [a, b] = [list.getBoundingClientRect(), el.getBoundingClientRect()]
          return [b.left - a.left, b.top - a.top, b.width, b.height].map(Math.round).join(' ')
        }),
      )
    const before = await layout()

    // A pointer passing over: in and out again within one task.
    await card(page, 'traybay').evaluate((el) => {
      const send = (type: string, relatedTarget: Element | null) =>
        el.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerType: 'mouse', relatedTarget }))
      send('pointerover', document.body)
      send('pointerout', document.body)
    })
    await page.waitForTimeout(500)
    expect(await moving(page)).toBe('scribe')

    await clip(page, 'pulse').hover()
    if (isMobile) {
      // A phone has no pointer to hover with: its emulated mouse takes no turn, a tap does.
      await page.waitForTimeout(500)
      expect(await moving(page)).toBe('scribe')
      await playButton(page, 'pulse').tap()
    }
    await expectPlaying(page, 'pulse')
    // On from there: Traybay is next.
    await nearEnd(page, 'pulse')
    await expectPlaying(page, 'traybay')

    await playButton(page, 'pulse').click()
    await expectPlaying(page, 'pulse')

    // Safari's Tab skips links unless asked, so a Tab makes the keyboard the one in use and focus is then moved.
    await page.keyboard.press('Tab')
    await playButton(page, 'traybay').focus()
    await expectPlaying(page, 'traybay')
    await expect(playButton(page, 'traybay')).toHaveAttribute('aria-current', 'true')

    expect((await watched(page)).most).toBe(1)
    // A change of turn moves nothing.
    expect(await layout()).toEqual(before)
  })

  test('one button pauses the round on its frame, and it stays paused until asked', { tag: '@cross-browser' }, async ({ page }) => {
    test.setTimeout(90_000)
    await page.goto(PATH)
    await expect(toggle(page)).toBeVisible()
    expect((await toggle(page).boundingBox())!.height).toBeGreaterThanOrEqual(44)
    // The only pause control: each clip's own is not offered here.
    await expect(page.locator('#desktop-apps').getByRole('button', { name: /pause/i })).toHaveCount(1)
    await center(page, 'pulse')
    await expectPlaying(page, 'scribe')
    await page.keyboard.press('Shift')
    await toggle(page).focus()
    await page.keyboard.press('Enter')
    await expect(toggle(page)).toHaveText('Play videos')
    await expectPlaying(page, '')
    const at = await video(page, 'scribe').evaluate((v: HTMLVideoElement) => v.currentTime)
    expect(at).toBeGreaterThan(0)
    // Held on that frame, with nothing dimmed, whatever is pointed at or scrolled to.
    await expect(page.locator('#tools-i-built [data-resting]')).toHaveCount(0)
    await clip(page, 'pulse').hover()
    await toTop(page)
    await center(page, 'pulse')
    await page.waitForTimeout(800)
    expect(await moving(page)).toBe('')
    expect(Math.abs((await video(page, 'scribe').evaluate((v: HTMLVideoElement) => v.currentTime)) - at)).toBeLessThan(0.3)
    await toggle(page).press('Enter')
    await expect(toggle(page)).toHaveText('Pause videos')
    await expectPlaying(page, 'scribe')
  })

  test('it stops off screen and in a background tab', { tag: '@cross-browser' }, async ({ page }) => {
    test.setTimeout(90_000)
    await page.goto(PATH)
    await expect(toggle(page)).toBeVisible()
    await center(page, 'pulse')
    await expectPlaying(page, 'scribe')
    await toTop(page)
    await expectPlaying(page, '')
    await center(page, 'pulse')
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
    await page.route(/\/builds\/pulse\/clip-app\.(webm|mp4)/, (route) => route.abort())
    await page.goto(PATH)
    await expect(toggle(page)).toBeVisible()
    await center(page, 'pulse')
    await expectPlaying(page, 'scribe')
    await nearEnd(page, 'scribe')
    await expectPlaying(page, 'traybay')
    await nearEnd(page, 'traybay')
    await expectPlaying(page, 'scribe')
  })

  test('where the browser refuses autoplay, the stills stay and the button starts the round', async ({ page }) => {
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
    await page.goto(PATH)
    await expect(toggle(page)).toBeVisible()
    await center(page, 'pulse')
    await expect(toggle(page)).toHaveText('Play videos', { timeout: 30_000 })
    await expect(page.locator('#tools-i-built [data-resting]')).toHaveCount(0)
    await toggle(page).click()
    await expect.poll(async () => (await moving(page)).split(' ').filter(Boolean).length, { timeout: 15_000 }).toBe(1)
  })

  test('each app has its name, one line, its download and its story, and no Star or GitHub', async ({ page }) => {
    await page.goto(PATH)
    const group = page.getByRole('group', { name: "Desktop apps I've built" })
    await expect(group.getByRole('heading', { level: 5 })).toHaveText(['Scribe', 'Pulse', 'Traybay'])
    for (const app of APPS) {
      const article = group.getByRole('article', { name: NAMES[app] })
      await expect(article.getByRole('link')).toHaveCount(2)
      await expect(article.getByRole('link', { name: 'Download for Windows', exact: true })).toHaveAttribute('href', `/download/${app}`)
      await expect(article.getByRole('link', { name: `Full story of ${NAMES[app]}`, exact: true })).toHaveAttribute('href', `/builds/${app}`)
    }
    // Each app's own page has its repo. (Scribe's has the GitHub link but no Star button.)
    for (const app of APPS) {
      await page.goto(`/builds/${app}`)
      await expect(page.locator(`main a[href="https://github.com/n8watkins/${app}"]`).first()).toBeAttached()
    }
  })

  test('the live page has none of it', async ({ page }) => {
    await page.goto('/')
    await expect(page.locator('#tools-i-built [data-app-clip]')).toHaveCount(3)
    await expect(page.locator('[data-app-turns], [data-turn-app]')).toHaveCount(0)
  })
})

for (const [system, userAgent, lead] of [
  ['Windows', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36', 'Download for Windows'],
  ['a Mac', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36', 'Full story of Scribe'],
] as const) {
  test.describe(`app videos in turn on ${system}`, () => {
    test.use({ userAgent, contextOptions: { reducedMotion: 'reduce' } })

    test(`Scribe leads with "${lead}"`, async ({ page }) => {
      // The page asks the browser's own hints first, which a user agent string does not change.
      await page.addInitScript(() => Object.defineProperty(navigator, 'userAgentData', { value: undefined }))
      await page.goto(PATH)
      await expect(card(page, 'scribe').getByRole('link').first()).toHaveAccessibleName(lead)
    })
  })
}

test.describe('app videos in turn on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, contextOptions: { reducedMotion: 'no-preference' } })

  test('the app in the middle of the screen has the turn, and loops while it stays there', { tag: '@cross-browser' }, async ({ page }) => {
    test.setTimeout(120_000)
    await page.goto(PATH)
    await expect(toggle(page)).toBeVisible()
    await watch(page)
    for (const app of ['scribe', 'pulse', 'traybay', 'pulse'] as const) {
      await center(page, app)
      await expectPlaying(page, app)
    }
    await nearEnd(page, 'pulse')
    await expect.poll(async () => (await watched(page)).turns.slice(-3), { timeout: 15_000 }).toEqual(['pulse', 'beat', 'pulse'])
    await expectPlaying(page, 'pulse')
    // Tapping another that is on screen gives it the turn, until the page scrolls on.
    await video(page, 'traybay').evaluate((el) => window.scrollBy({ top: el.getBoundingClientRect().top - window.innerHeight * 0.85, behavior: 'instant' }))
    await expectPlaying(page, 'pulse')
    const box = (await clip(page, 'traybay').boundingBox())!
    await page.mouse.click(box.x + box.width / 2, box.y + 60)
    await expectPlaying(page, 'traybay')
    expect((await watched(page)).most).toBe(1)
    await toTop(page)
    await expectPlaying(page, '')
  })
})

test.describe('app videos in turn under reduced motion', () => {
  test.use({ viewport: { width: 1440, height: 900 }, contextOptions: { reducedMotion: 'reduce' } })

  test('three stills, none dimmed, and no video is asked for', { tag: '@cross-browser' }, async ({ page }) => {
    const fetched: string[] = []
    page.on('request', (r) => {
      if (CLIP_FILE.test(r.url())) fetched.push(r.url())
    })
    await page.goto(PATH)
    for (const app of APPS) {
      await center(page, app)
      const poster = clip(page, app).locator('img[data-tour-poster]')
      await expect.poll(() => poster.evaluate((i: HTMLImageElement) => i.naturalWidth), { message: app }).toBeGreaterThan(0)
    }
    await page.waitForTimeout(500)
    expect(fetched).toEqual([])
    await expect(page.locator('#tools-i-built [data-resting]')).toHaveCount(0)
    await expect(toggle(page)).toHaveCount(0)
    await expect(page.locator('#desktop-apps').getByRole('button')).toHaveCount(0)
  })
})

for (const viewport of [
  { width: 390, height: 844 },
  { width: 640, height: 900 },
  { width: 768, height: 1024 },
  { width: 1024, height: 768 },
  { width: 1300, height: 900 },
  { width: 1440, height: 900 },
  { width: 1920, height: 1080 },
]) {
  test.describe(`app videos in turn at ${viewport.width}px`, () => {
    test.use({ viewport, contextOptions: { reducedMotion: 'reduce' } })

    test('each window fills its frame at its own shape, and both sides end level', async ({ page }) => {
      await page.goto(PATH)
      // The newsletter strip above gives its room back once it hears the switch is off (it is, in tests): measure after that.
      await expect(page.locator('[data-newsletter="strip"]')).toHaveCount(0)
      const box = async (selector: string) => (await page.locator(`#tools-i-built ${selector}`).boundingBox())!
      const [scribe, pulse, traybay] = await Promise.all(APPS.map((app) => box(`[data-app-clip="${app}"] video`)))
      for (const [app, v] of [['scribe', scribe], ['pulse', pulse], ['traybay', traybay]] as const) {
        expect(Math.abs(v.width / v.height / SHAPE[app] - 1), app).toBeLessThan(0.01)
      }
      const bottom = async (app: App) => {
        const b = await box(`[data-turn-app="${app}"] [data-app-actions]`)
        return b.y + b.height
      }
      const list = await box('[data-app-turns-list]')
      const from = (width: number) => page.evaluate((w) => window.matchMedia(`(min-width: ${w}px)`).matches, width)
      if (!(await from(640))) {
        for (const v of [scribe, pulse, traybay]) expect(list.width - v.width).toBeLessThanOrEqual(2.5)
      } else if (!(await from(1280))) {
        expect(list.width - scribe.width).toBeLessThanOrEqual(2.5)
        expect(Math.abs(pulse.y - traybay.y)).toBeLessThanOrEqual(1)
        expect(Math.abs(pulse.height - traybay.height)).toBeLessThanOrEqual(1.5)
        expect(Math.abs((await bottom('pulse')) - (await bottom('traybay')))).toBeLessThanOrEqual(1)
      } else {
        expect(Math.abs(scribe.y - pulse.y)).toBeLessThanOrEqual(1.5)
        expect(Math.abs(traybay.y + traybay.height - (await bottom('pulse')))).toBeLessThanOrEqual(3)
      }
      const spills = await page.locator('[data-turn-app] [data-app-actions]').evaluateAll((els) =>
        els.flatMap((el) => [...el.querySelectorAll('a')].filter((a) => a.getBoundingClientRect().right > el.getBoundingClientRect().right + 0.5).map((a) => a.textContent)),
      )
      expect(spills).toEqual([])
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(viewport.width)
    })
  })
}
