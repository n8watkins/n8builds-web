import { test, expect, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

/**
 * Scribe's page (/builds/scribe), in its own layout (owner, 2026-12-16; the real
 * page since 2026-12-21): a promise and Download beside Play
 * sample, what you said and what Scribe pastes, why and how to paste your voice
 * (since Scribe 0.22.0), a working copy of the window
 * beside what it does (hover, focus or tap a feature to play it), one privacy
 * sentence, why and how it is built, a short build log, one closing call to
 * action and three more builds, all on dark (owner, 2026-12-20 and 21). Its metadata and
 * its old previews' redirects are checked in api/seo.spec.ts.
 */

const isPhone = (page: Page) => (page.viewportSize()?.width ?? 1280) < 1024

test.describe("Scribe's page", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/builds/scribe')
  })

  test('is indexable, and leads with a promise, Download and Play sample', { tag: ['@smoke', '@cross-browser'] }, async ({ page }) => {
    await expect(page.locator('meta[name="robots"][content*="noindex"]')).toHaveCount(0)
    await expect(page).toHaveTitle('Scribe: Speech-to-text for Windows | n8builds')
    const hero = page.locator('[data-scribe-hero]')
    await expect(hero.getByRole('heading', { level: 1, name: 'Scribe' })).toBeVisible()
    await expect(hero.locator('[data-headline]')).toHaveText('Talk in any app. As text, or as your voice.')
    await expect(hero.getByRole('link', { name: 'Download for Windows' })).toHaveAttribute('href', '/download/scribe')
    await expect(hero.getByRole('link', { name: 'Play sample' })).toBeVisible()
    // The version and size come from the release the Download fetches.
    await expect(page.locator('#scribe-download-facts')).toContainText('Windows 10 and 11, 64-bit · v0.8.0 · 12 MB')
    // Only updates are signed, so Windows warns about the installer; said beside the download.
    await expect(hero.locator('[data-smartscreen]')).toContainText('More info, then Run anyway')
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width)
  })

  // Links from before 2026-12-21, when the page had the shared build layout and its sidebar.
  test('keeps every anchor of its old layout', async ({ page }) => {
    for (const [id, words] of [
      ['features', 'What Scribe does.'],
      ['story', 'Why I built it.'],
      ['built', "How it's built."],
      // Process notes are gone; the link lands on the parts it is made of.
      ['process', 'scribe-core · Rust'],
      ['log', 'Build log.'],
      ['more', 'More that runs on your PC.'],
    ]) {
      await expect(page.locator(`[id="${id}"]`), id).toHaveCount(1)
      await expect(page.locator(`[id="${id}"]`), id).toContainText(words)
    }
    await page.goto('/builds/scribe#process')
    await expect(page.locator('#process')).toBeInViewport()
  })

  test('lists its seven features with a mark each, and nothing still to come', async ({ page }) => {
    const items = page.getByRole('region', { name: 'What Scribe does' }).getByRole('listitem')
    await expect(items).toHaveCount(7)
    for (const item of await items.all()) await expect(item.locator('svg').first()).toBeAttached()
    await expect(page.locator('main')).not.toContainText('Coming soon')
  })

  test('has the build’s facts at a glance, right under the promise', async ({ page }) => {
    const glance = page.getByRole('region', { name: 'Scribe at a glance' })
    await expect(glance).toBeVisible()
    await expect(glance).toContainText('Desktop app')
    // The license is GitHub's (MIT on the live site); the test server's recorded repo facts have none, so it is left out.
    // The version and date of the release the Download fetches (the test fixture's), as other build pages' sidebars.
    await expect(glance).toContainText('v0.8.0')
    await expect(glance).toContainText('last shipped')
    await expect(glance.getByRole('link', { name: /n8watkins\/scribe/ })).toHaveAttribute('href', 'https://github.com/n8watkins/scribe')
    // Slint's mark leads the stack's marks.
    const marks = glance.getByRole('list', { name: "Scribe's stack" }).getByRole('listitem')
    await expect(marks.first()).toHaveAttribute('title', 'Slint')
    expect(await marks.count()).toBeGreaterThanOrEqual(5)
    // Close to the hero: before the sample and the live window.
    const [hero, strip, said] = await Promise.all(
      ['[data-scribe-hero]', '[data-at-a-glance]', '[data-said-pasted]'].map((s) => page.locator(s).boundingBox()),
    )
    expect(strip!.y).toBeGreaterThan(hero!.y)
    expect(strip!.y).toBeLessThan(said!.y)
  })

  test('the sample is played with: the words land in a message box when it ends', async ({ page }) => {
    const block = page.locator('[data-said-pasted]')
    await expect(block.getByRole('heading', { name: 'What you said' })).toBeVisible()
    await expect(block.getByRole('heading', { name: 'What Scribe pastes' })).toBeVisible()
    await expect(block.locator('[data-said-words]')).toContainText('Okay, um, note for tomorrow.')
    await expect(block).toContainText('Sample voice, made by a computer.')
    await expect(block.locator('audio')).toHaveAttribute('src', '/builds/scribe/sample-note.mp3')
    // Nothing has landed before the sample plays.
    const box = block.locator('[data-pasted]')
    await expect(box).toContainText('Press play')
    await expect(box).not.toContainText('landlord')
    // The clip ending (fired here, so the test does not wait on audio) lands the clean text.
    await block.locator('audio').evaluate((a) => a.dispatchEvent(new Event('ended')))
    await expect(box).toHaveText('Okay, note for tomorrow. Email the landlord about the heater and pick up the package before six.')
    await expect(block.locator('[data-message-box]')).toContainText('Pasted by Scribe')
    await expect(block.getByRole('button', { name: 'Play the sample again' })).toBeVisible()
  })

  test('calls the demo a working copy, never the real window', async ({ page }) => {
    await expect(page.locator('[data-try-cue]')).toContainText('a working copy of Scribe')
    await expect(page.locator('[data-build-picture] figcaption')).toContainText('A working copy of Scribe')
    const words = await page.locator('main').innerText()
    expect(words).not.toMatch(/real window|this is Scribe/i)
  })

  test('says once what the download is, and plainly what updates and what is paused', async ({ page }) => {
    const words = (await page.locator('main').textContent())!
    expect(words.split('earlier Tauri build')).toHaveLength(2)
    const built = page.getByRole('region', { name: "How it's built." })
    await expect(built).toContainText('Copies installed with the regular Windows setup update themselves. MSI, Mac and Linux copies do not.')
    await expect(built).toContainText('Paused. The last version still works')
    await expect(built.getByRole('link', { name: /Get 0\.21\.2 on GitHub/ })).toHaveAttribute('href', 'https://github.com/n8watkins/scribe/releases/tag/v0.21.2')
    await expect(built).toContainText('Dictations are kept for 30 days unless you change it')
    await expect(page.getByRole('region', { name: 'How it runs.' })).toHaveCount(0)
    await expect(page.locator('#story')).toContainText('Many dictation tools stream your voice')
  })

  test('shares its edges with the site’s header and footer at desktop widths', async ({ page }) => {
    test.skip(isPhone(page), 'a desktop check')
    for (const width of [1280, 1440, 1920]) {
      await page.setViewportSize({ width, height: 900 })
      const edges = await page.evaluate(() => {
        const inner = (el: Element) => {
          const box = el.getBoundingClientRect()
          return Math.round(box.left + parseFloat(getComputedStyle(el).paddingLeft))
        }
        return {
          header: inner(document.querySelector('nav .max-w-site')!),
          page: inner(document.querySelector('[data-scribe-band]')!),
          footer: inner(document.querySelector('[data-site-footer] .max-w-site')!),
        }
      })
      expect(edges.page, `${width}px`).toBe(edges.header)
      expect(edges.page, `${width}px`).toBe(edges.footer)
    }
  })

  test('on a phone, the sticky bar’s Download is the page’s cream button', async ({ page }) => {
    test.skip(!isPhone(page), 'a phone check')
    await page.locator('[data-privacy]').scrollIntoViewIfNeeded()
    const bar = page.locator('[data-sticky-app-bar="shown"]')
    await expect(bar).toBeVisible()
    await expect(bar.getByRole('link', { name: /Download/ })).toHaveCSS('background-color', 'rgb(236, 232, 222)')
  })

  test('drives the live window from the feature list: hover or focus on a desktop, a tap on a phone', async ({ page }) => {
    const features = page.getByRole('region', { name: 'What Scribe does' })
    const history = features.getByRole('button', { name: /^Searchable history/ })
    await features.scrollIntoViewIfNeeded()
    // No "Show me" buttons: the rows themselves drive the demo.
    await expect(features.getByText('Show me')).toHaveCount(0)
    if (isPhone(page)) {
      await history.tap()
    } else {
      await history.hover()
    }
    await expect(history).toHaveAttribute('aria-pressed', 'true')
    const app = page.getByRole('group', { name: 'Scribe window' })
    await expect(app.getByRole('heading', { level: 1, name: 'History' })).toBeVisible()

    if (!isPhone(page)) {
      // Keyboard focus does the same.
      const notes = features.getByRole('button', { name: /^Notes and export/ })
      // The pointer off the list first, so only the keyboard drives it.
      await page.mouse.move(2, 2)
      await history.focus()
      await page.keyboard.press('Tab')
      await expect(notes).toBeFocused()
      // The demo is asked for the scene (the same request a hover makes; scribe-demo.spec.ts checks each scene).
      await expect(notes).toHaveAttribute('aria-pressed', 'true')
      // Beside each other from 1024px: the list on the left, the window on the right.
      const [list, demo] = [await features.boundingBox(), await page.locator('[data-build-picture]').boundingBox()]
      expect(list!.x + list!.width).toBeLessThanOrEqual(demo!.x)
    } else {
      // Stacked on a phone: the window above the list. Both measured at once, since the tap scrolls the page.
      const [demoBottom, listTop] = await page.evaluate(() => [
        document.querySelector('[data-build-picture]')!.getBoundingClientRect().bottom,
        document.getElementById('features')!.getBoundingClientRect().top,
      ])
      expect(demoBottom).toBeLessThanOrEqual(listTop)
    }
  })

  test('hands each feature to the visitor: a click sets it up in the window and points at what to use', async ({ page }) => {
    const features = page.getByRole('region', { name: 'What Scribe does' })
    const themes = features.getByRole('button', { name: /^Seven themes/ })
    const app = page.getByRole('group', { name: 'Scribe window' })
    await features.scrollIntoViewIfNeeded()
    // The window says it can be used.
    await expect(page.locator('[data-try-cue]')).toContainText('Try it:')
    if (isPhone(page)) {
      // Scaled down to watch on a phone: the line over the window carries the prompt.
      await themes.tap()
      await expect(app.getByRole('heading', { level: 1, name: 'Appearance' })).toBeVisible()
      await expect(page.locator('[data-try-cue]')).toContainText('Click through the themes')
      return
    }
    await themes.click()
    await expect(app.getByRole('heading', { level: 1, name: 'Appearance' })).toBeVisible()
    await expect(app.locator('[data-coach="themes"]')).toContainText('Click through the themes')
    await expect(app.locator('.themes[data-try-on]')).toHaveCount(1)
    // The focus is in the themes, so the keyboard works at once too.
    await expect(app.getByRole('radiogroup', { name: 'Color theme' }).getByRole('radio', { checked: true })).toBeFocused()
    // The visitor drives it: each theme changes the window, and the prompt steps aside.
    const before = await app.getAttribute('data-theme-name')
    await app.locator('[data-theme-card]:not([aria-checked="true"])').nth(2).click()
    await expect(app).not.toHaveAttribute('data-theme-name', before!)
    await expect(app.locator('[data-coach]')).toHaveCount(0)

    // A dictation is the visitor's to start: nothing plays until they press Start.
    await page.mouse.move(2, 2)
    await features.getByRole('button', { name: /^Works in any app/ }).click()
    await expect(app.locator('[data-coach="dictate"]')).toBeVisible()
    await expect(app.locator('[data-start]')).toBeFocused()
    await expect(app.getByRole('button', { name: 'Stop' })).toHaveCount(0)
    await app.locator('[data-start]').click()
    // Recording: Stop in the window's bar and on the pill.
    await expect(app.getByRole('button', { name: 'Stop' }).first()).toBeVisible()
  })

  test('has no screenshots section, shows how it is built with Slint’s badge, and closes with one call to action', async ({ page }) => {
    // The screenshots section is gone (owner, 2026-12-20): the live window shows the app.
    await expect(page.getByRole('region', { name: 'Inside the app' })).toHaveCount(0)

    // Built with: Slint's own badge, under How it's built.
    const badge = page.locator('#built [data-built-with]')
    await expect(badge.getByRole('img', { name: 'Made with Slint' })).toBeVisible()
    await expect(badge.getByRole('link')).toHaveAttribute('href', 'https://slint.dev')

    // A recording you paste goes where you paste it, so never "the audio never leaves".
    await expect(page.locator('[data-privacy] h2 + p')).toHaveText('The audio stays on your PC, unless you paste your recording somewhere yourself.')
    const closing = page.locator('[data-closing]')
    await expect(closing.getByRole('heading', { name: 'Stop typing what you can say.' })).toBeVisible()
    await expect(closing.getByRole('link', { name: 'Download for Windows' })).toHaveAttribute('href', '/download/scribe')

    // The stack is the native app's, with one line on what the download is.
    await expect(page.locator('[data-stack-note]')).toHaveText('The download is the native app, new in 0.22. It replaces the earlier Tauri build.')
    const built = page.locator('#built dl').filter({ has: page.locator('[data-stack-row]') })
    await expect(built).toContainText('Slint 1.19 · Rust')
    for (const gone of ['Tauri', 'React', 'WebView2']) await expect(built).not.toContainText(gone)
    // Every part of the stack has its mark; the native window has Slint's and Rust's.
    const rows = built.locator('[data-stack-row]')
    expect(await rows.count()).toBeGreaterThanOrEqual(6)
    for (const row of await rows.all()) expect(await row.locator('[data-stack-marks] > *').count()).toBeGreaterThan(0)
    await expect(rows.first().locator('[data-stack-marks] > *')).toHaveCount(2)
  })

  test('keeps "What Scribe does" on one line on a desktop', async ({ page }) => {
    test.skip(isPhone(page), 'a desktop check')
    for (const width of [1024, 1280, 1440]) {
      await page.setViewportSize({ width, height: 900 })
      const heading = page.locator('#features-heading')
      const [height, line, fits] = await heading.evaluate((el) => [
        el.getBoundingClientRect().height,
        parseFloat(getComputedStyle(el).fontSize),
        el.scrollWidth <= (el.parentElement as HTMLElement).clientWidth,
      ])
      expect(height, `${width}px`).toBeLessThan(line * 1.5)
      expect(fits, `${width}px`).toBe(true)
    }
  })

  test('sets its headings in the serif, on dark, with text that passes AA', async ({ page }) => {
    const hero = page.locator('[data-headline]')
    expect(await hero.evaluate((el) => getComputedStyle(el).fontFamily)).toMatch(/Newsreader|scribe/i)
    // Dark from the top (owner, 2026-12-20): the page runs up under the site's bar, with no light band anywhere.
    const colors = await page.evaluate(() => {
      const bg = (el: Element | null) => getComputedStyle(el!).backgroundColor
      const fg = (el: Element | null) => getComputedStyle(el!).color
      return {
        main: bg(document.querySelector('main')),
        page: bg(document.querySelector('[data-scribe-hero]')!.closest('main > div')),
        band: bg(document.querySelector('[data-scribe-band]')),
        panel: bg(document.querySelector('[data-demo-panel]')),
        shadow: getComputedStyle(document.querySelector('[data-demo-panel]')!).getPropertyValue('--sd-shadow'),
        headline: fg(document.querySelector('[data-headline]')),
        accent: fg(document.querySelector('[data-headline] em')),
        body: fg(document.querySelector('[data-scribe-hero] p:not([data-headline])')),
        quiet: fg(document.getElementById('scribe-download-facts')),
      }
    })
    expect(colors.main).toBe('rgb(10, 13, 20)')
    expect(colors.page).toBe('rgb(10, 13, 20)')
    // The live window sits on the page's own color (owner, 2026-12-20): no band or panel of its own,
    // only a shadow on the window itself.
    expect(colors.band).toBe('rgba(0, 0, 0, 0)')
    expect(colors.panel).toBe('rgba(0, 0, 0, 0)')
    expect(colors.shadow.toLowerCase()).toContain('#8ea2ff')
    expect(colors.accent).toBe('rgb(142, 162, 255)')

    const rgb = (c: string) => c.match(/\d+/g)!.slice(0, 3).map(Number)
    const lum = (c: string) => {
      const [r, g, b] = rgb(c).map((v) => {
        const s = v / 255
        return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
      })
      return 0.2126 * r + 0.7152 * g + 0.0722 * b
    }
    const ratio = (a: string, b: string) => {
      const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x)
      return (hi + 0.05) / (lo + 0.05)
    }
    for (const name of ['headline', 'accent', 'body', 'quiet'] as const) {
      expect(ratio(colors[name], colors.page), name).toBeGreaterThanOrEqual(4.5)
    }
  })

  test('keeps the site’s own build log, short, with a link to the rest', async ({ page }) => {
    const log = page.locator('#log section[aria-labelledby="build-log-heading"]')
    await log.scrollIntoViewIfNeeded()
    await expect(log.getByRole('heading', { name: 'Build log.' })).toBeVisible()
    // The count is said once, on the link to the rest.
    await expect(log).toContainText('The latest shipped to Scribe, pulled from GitHub.')
    const rows = log.locator('ul > li')
    expect(await rows.count()).toBeGreaterThan(0)
    expect(await rows.count()).toBeLessThanOrEqual(4)
    await expect(log.getByRole('link', { name: /^See all/ })).toHaveAttribute('href', '/builds?build=scribe#activity')
  })

  test('ends on three more builds that run on your PC, each led by the app itself', async ({ page }) => {
    const more = page.getByRole('region', { name: 'More that runs on your PC.' })
    const cards = more.locator('[data-more-build]')
    await expect(cards).toHaveCount(3)
    for (const [i, slug] of ['pulse', 'traybay', 'voicedock'].entries()) {
      await expect(cards.nth(i)).toHaveAttribute('data-more-build', slug)
      await expect(cards.nth(i)).toHaveAttribute('href', `/builds/${slug}`)
      await cards.nth(i).scrollIntoViewIfNeeded()
      await expect.poll(() => cards.nth(i).locator('img').evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0)
    }
    await expect(page.locator('[data-all-builds]')).toHaveAttribute('href', '/builds')
  })

  test('plays a card’s clip only while it is hovered or focused on a desktop, and never with reduced motion', async ({ page }) => {
    const card = page.locator('[data-more-build="voicedock"]')
    const video = card.locator('video')
    await card.scrollIntoViewIfNeeded()
    await expect(video).toHaveCount(0)
    if (isPhone(page)) {
      await card.focus()
      await expect(video).toHaveCount(0)
      return
    }
    await card.hover()
    await expect(video).toHaveCount(1)
    expect(await video.evaluate((v: HTMLVideoElement) => v.muted)).toBe(true)
    await page.mouse.move(2, 2)
    await expect(video).toHaveCount(0)
    await card.focus()
    await expect(video).toHaveCount(1)
    await card.blur()
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await card.focus()
    await expect(video).toHaveCount(0)
  })
})

/**
 * Voice paste (owner, 2026-12-27): the sample goes out as a recording, and a
 * section says who can listen. The sample's play and end are fired here, so no
 * test waits on audio.
 */
const FILE = 'Okay, note for tomorrow. Email the.wav'
const TEXT = 'Okay, note for tomorrow. Email the landlord about the heater and pick up the package before six.'

const block = (page: Page) => page.locator('[data-said-pasted]')
const shiftKey = (page: Page) => block(page).getByRole('button', { name: /^Shift/ })
const pill = (page: Page) => block(page).locator('[data-pill]')
const fire = (page: Page, event: 'play' | 'ended') =>
  block(page)
    .locator('audio')
    .first()
    .evaluate((audio, name) => audio.dispatchEvent(new Event(name)), event)

test.describe("Scribe's page with your voice", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/builds/scribe')
  })

  test('explains who can listen, and how', async ({ page }) => {
    const section = page.getByRole('region', { name: 'Let the AI hear you.' })
    await expect(section).toContainText('multimodal, which means they take in sound as well as text, and GPT-6.3 Astra is one')
    await expect(section.locator('[data-voice-steps] > li')).toHaveText([/Start talking\./, /Tap Shift\..*green/, /Let go\..*\.wav/])
    await expect(section).toContainText('but not on Free')
    await expect(section).toContainText('A terminal always gets the words.')
    await expect(section.getByRole('link', { name: /OpenAI's guide/ })).toHaveAttribute('href', /^https:\/\/help\.openai\.com\//)
    await expect(section).not.toContainText(/claude/i)
    // Right under the sample it can be tried on.
    const [said, voice] = await Promise.all([block(page).boundingBox(), section.boundingBox()])
    expect(voice!.y).toBeGreaterThan(said!.y)
  })

  test('the Shift key on the page pastes the recording instead of the text, and back', { tag: '@cross-browser' }, async ({ page }) => {
    const key = shiftKey(page)
    const press = () => (isPhone(page) ? key.tap() : key.click())
    await expect(key).toHaveAttribute('aria-pressed', 'false')
    await expect(pill(page)).toHaveAttribute('data-pill', 'text')

    await fire(page, 'play')
    await press()
    await expect(key).toHaveAttribute('aria-pressed', 'true')
    await expect(pill(page)).toHaveAttribute('data-pill', 'voice')
    // Green, as in the app.
    await expect(pill(page).getByText('Voice')).toHaveCSS('color', 'rgb(74, 222, 128)')

    await fire(page, 'ended')
    const file = block(page).locator('[data-sound-file]')
    await expect(file).toContainText(FILE)
    await expect(block(page).locator('[data-message-box]')).toContainText('Pasted by Scribe')
    await expect(block(page).locator('[data-message-box]')).not.toContainText('landlord')
    // Said to a screen reader too.
    await expect(block(page).locator('[data-pasted]')).toHaveText(`Pasted a sound file: ${FILE}`)
    await expect(pill(page)).toHaveAttribute('data-pill', 'sent')

    // The file is there to hear.
    await expect(file.getByRole('button', { name: `Play ${FILE}` })).toBeVisible()
    await file.locator('audio').evaluate((audio) => audio.dispatchEvent(new Event('play')))
    await expect(file.getByRole('button', { name: `Pause ${FILE}` })).toBeVisible()

    // Shift changes nothing that has landed: the sample starts over, for the text this time.
    await press()
    await expect(file).toHaveCount(0)
    await expect(block(page)).toHaveAttribute('data-phase', 'ready')
    await fire(page, 'ended')
    await expect(block(page).locator('[data-pasted]')).toHaveText(TEXT)
  })

  test('the keyboard’s Shift works while the sample plays, by itself and tapped', async ({ page }) => {
    test.skip(isPhone(page), 'a keyboard check')
    const key = shiftKey(page)
    // Nothing plays and the focus is elsewhere: Shift is not for this block.
    await page.keyboard.press('Shift')
    await expect(key).toHaveAttribute('aria-pressed', 'false')

    await fire(page, 'play')
    await page.keyboard.press('Shift')
    await expect(key).toHaveAttribute('aria-pressed', 'true')
    await page.keyboard.press('Shift')
    await expect(key).toHaveAttribute('aria-pressed', 'false')

    // Shift with another key, Shift with a click, and Shift held for longer than a tap are something else.
    await page.keyboard.press('Shift+A')
    await expect(key).toHaveAttribute('aria-pressed', 'false')
    await page.locator('[data-said-words]').click({ modifiers: ['Shift'] })
    await expect(key).toHaveAttribute('aria-pressed', 'false')
    await page.keyboard.down('Shift')
    await page.waitForTimeout(600)
    await page.keyboard.up('Shift')
    await expect(key).toHaveAttribute('aria-pressed', 'false')
  })

  test('keeps Shift+Tab and typing as they are, even while the sample plays', async ({ page }) => {
    test.skip(isPhone(page), 'a keyboard check')
    const key = shiftKey(page)
    await fire(page, 'play')
    await key.focus()
    await page.keyboard.press('Shift+Tab')
    await expect(block(page).locator('[data-sample-toggle]')).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(key).toBeFocused()
    await expect(key).toHaveAttribute('aria-pressed', 'false')

    // A field on the page takes capitals, and a tap of Shift there is the field's own.
    await page.evaluate(() => {
      const field = document.createElement('input')
      field.id = 'typing'
      document.querySelector('main')!.prepend(field)
    })
    const field = page.locator('#typing')
    await field.focus()
    await page.keyboard.press('Shift+H')
    await page.keyboard.type('i')
    await page.keyboard.press('Shift')
    await expect(field).toHaveValue('Hi')
    await expect(key).toHaveAttribute('aria-pressed', 'false')

    // With the focus on the key, Enter, Space and Shift itself all work it.
    await key.focus()
    for (const [press, pressed] of [['Enter', 'true'], ['Space', 'false'], ['Shift', 'true']]) {
      await page.keyboard.press(press)
      await expect(key, press).toHaveAttribute('aria-pressed', pressed)
    }
  })

  test('voice paste is a feature like the others, tried on the sample', async ({ page }) => {
    const features = page.getByRole('region', { name: 'What Scribe does' })
    await expect(features.getByRole('listitem')).toHaveCount(7)
    const row = features.getByRole('link', { name: /^Voice paste/ })
    await row.scrollIntoViewIfNeeded()
    await row.click()
    await expect(page).toHaveURL(/#said$/)
    await expect(block(page).getByRole('heading', { name: 'What you said.' })).toBeInViewport()
    await expect(shiftKey(page)).toHaveAttribute('aria-pressed', 'true')
    await expect(block(page).locator('[data-pasted]')).toContainText('The recording lands here')
  })

  test('holds the pill still under reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    const shape = () => pill(page).locator('[style*="scaleY"]').evaluateAll((bars) => bars.map((bar) => (bar as HTMLElement).style.transform).join())
    const before = await shape()
    await fire(page, 'play')
    await expect(block(page)).toHaveAttribute('data-phase', 'listening')
    expect(await shape()).toBe(before)
  })

  test('fits every width, with the promise’s italic phrase whole on a desktop', async ({ page }) => {
    test.skip(isPhone(page), 'sets its own widths')
    for (const width of [320, 390, 768, 1280, 1920]) {
      await page.setViewportSize({ width, height: 900 })
      const { sideways, phrase, line } = await page.evaluate(() => {
        window.scrollTo(400, 0)
        const em = document.querySelector('[data-headline] em')!
        return { sideways: window.scrollX, phrase: em.getBoundingClientRect().height, line: parseFloat(getComputedStyle(em).fontSize) }
      })
      expect(sideways, `${width}px`).toBe(0)
      if (width >= 1280) expect(phrase, `${width}px`).toBeLessThan(line * 1.5)
    }
  })

  test('has no serious accessibility problem, with a file landed', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await fire(page, 'play')
    await shiftKey(page).click()
    await fire(page, 'ended')
    await expect(block(page).locator('[data-sound-file]')).toBeVisible()
    await page.locator('#voice-paste').scrollIntoViewIfNeeded()
    const { violations } = await new AxeBuilder({ page }).include('[data-said-pasted]').include('#voice-paste').include('#features').analyze()
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([])
  })
})
