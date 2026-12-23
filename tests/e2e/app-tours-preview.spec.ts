import { expect, test, type Page } from '@playwright/test'

// Pulse's and Traybay's tour clips on the homepage, previewed at /preview/app-tours (owner, 2026-12-20:
// "put pulse and traybay videos on the homepage in a preview"): each card in the Loadout's desktop apps
// shows its app at work at every width, the way Scribe's row shows Scribe. The live / shows each app's own
// window instead since 2026-12-22 (home-app-videos.spec.ts).

const APPS = ['pulse', 'traybay'] as const
const PATH = '/preview/app-tours'

const card = (page: Page, slug: string) => page.locator(`#tools-i-built [data-desktop-build="${slug}"]`)
const video = (page: Page, slug: string) => page.locator(`#tools-i-built [data-app-tour="${slug}"] video`)
// What the visitor sees: the picture moving. `!paused` alone is not that (WebKit reports it unpaused before a frame).
const moving = (page: Page, slug: string) =>
  video(page, slug).evaluate(async (v: HTMLVideoElement) => {
    const from = v.currentTime
    await new Promise((r) => setTimeout(r, 300))
    return !v.paused && v.currentTime > from
  })

for (const viewport of [
  { width: 390, height: 844 },
  { width: 768, height: 1024 },
  { width: 1280, height: 900 },
]) {
  test.describe(`app tours at ${viewport.width}px`, () => {
    test.use({ viewport, contextOptions: { reducedMotion: 'no-preference' } })

    test('Pulse and Traybay load nothing until near view, play on screen and pause off it', async ({ page }) => {
      test.setTimeout(60_000)
      await page.goto(PATH)
      for (const slug of APPS) {
        const clip = video(page, slug)
        await expect(page.locator(`#tools-i-built [data-app-tour="${slug}"]`)).toBeVisible()
        // No sources before it is on screen: the homepage's first load does not fetch the clips.
        await expect(clip.locator('source')).toHaveCount(0)
        await expect(clip).toHaveAttribute('preload', 'none')
        await expect(clip).toHaveAttribute('aria-label', new RegExp(`^A tour of ${slug === 'pulse' ? "Pulse's" : "Traybay's"} `))
        // Firefox has no playsInline property, so read the attribute iOS uses.
        expect(await clip.evaluate((v: HTMLVideoElement) => ({ loop: v.loop, inline: v.hasAttribute('playsinline'), controls: v.controls }))).toEqual({
          loop: true,
          inline: true,
          controls: false,
        })
      }
      for (const slug of APPS) {
        const clip = video(page, slug)
        await clip.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
        await expect(clip.locator('source')).toHaveCount(2)
        await expect.poll(() => clip.evaluate((v: HTMLVideoElement) => v.currentSrc)).toContain(`/builds/${slug}/tour.`)
        await expect.poll(() => moving(page, slug), { timeout: 15_000, message: slug }).toBe(true)
        expect(await clip.evaluate((v: HTMLVideoElement) => v.muted)).toBe(true)
        await expect(page.getByRole('button', { name: `Pause the ${slug === 'pulse' ? 'Pulse' : 'Traybay'} tour` }).filter({ visible: true })).toBeVisible()
        // Off screen it pauses.
        await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
        await expect.poll(() => clip.evaluate((v: HTMLVideoElement) => v.paused), { message: slug }).toBe(true)
      }
    })

    test("the clip's frame is the video's 16:10, and the two cards stay level", async ({ page }) => {
      await page.goto(PATH)
      for (const slug of APPS) {
        const box = (await video(page, slug).boundingBox())!
        expect(Math.abs(box.width / box.height - 1.6)).toBeLessThan(0.02)
      }
      const [pulse, traybay] = await Promise.all(APPS.map(async (slug) => (await card(page, slug).boundingBox())!))
      if (viewport.width >= 640) {
        // Side by side: the same top and the same height.
        expect(Math.abs(pulse.y - traybay.y)).toBeLessThan(1)
        expect(Math.abs(pulse.height - traybay.height)).toBeLessThan(1)
      }
    })
  })
}

test.describe('app tours under reduced motion', () => {
  test.use({ viewport: { width: 1280, height: 900 }, contextOptions: { reducedMotion: 'reduce' } })

  test('each card stays on its poster and loads no video', async ({ page }) => {
    await page.goto(PATH)
    for (const slug of APPS) {
      const clip = video(page, slug)
      await clip.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
      await expect(page.locator(`#tools-i-built [data-app-tour="${slug}"] img[data-tour-poster]`)).toHaveAttribute('src', new RegExp(`${slug}(%2F|/)tour-poster\\.webp`))
      await page.waitForTimeout(500)
      await expect(clip.locator('source')).toHaveCount(0)
      expect(await clip.evaluate((v: HTMLVideoElement) => v.paused)).toBe(true)
    }
  })
})

test.describe('the preview stays a preview', () => {
  test.use({ viewport: { width: 1280, height: 900 } })

  test('it is unlisted, and the live homepage has none of its cards', async ({ page }) => {
    await page.goto(PATH)
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
    await page.goto('/')
    for (const slug of APPS) await expect(card(page, slug)).toHaveCount(0)
    await expect(page.locator('#tools-i-built [data-app-tour]')).toHaveCount(0)
  })
})
