import { test, expect, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

/**
 * Scribe's page for the day voice paste ships, /preview/builds/scribe-voice
 * (owner, 2026-12-27; pending his look): the live page's own component with
 * voice paste on. What the two share is checked in scribe-page.spec.ts, and
 * that the preview stays out of search in api/previews-unlisted.spec.ts.
 *
 * The sample's play and end are fired here, so no test waits on audio.
 */
const PREVIEW = '/preview/builds/scribe-voice'
const FILE = 'Okay, note for tomorrow. Email the.wav'
const TEXT = 'Okay, note for tomorrow. Email the landlord about the heater and pick up the package before six.'

const isPhone = (page: Page) => (page.viewportSize()?.width ?? 1280) < 1024

const block = (page: Page) => page.locator('[data-said-pasted]')
const shiftKey = (page: Page) => block(page).getByRole('button', { name: /^Shift/ })
const pill = (page: Page) => block(page).locator('[data-pill]')
const fire = (page: Page, event: 'play' | 'ended') =>
  block(page)
    .locator('audio')
    .first()
    .evaluate((audio, name) => audio.dispatchEvent(new Event(name)), event)

test.describe("Scribe's page with voice paste", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(PREVIEW)
  })

  test('promises text and voice, with nothing still to come', async ({ page }) => {
    await expect(page.locator('[data-headline]')).toHaveText('Talk in any app. As text, or as your voice.')
    await expect(page.locator('[data-coming]')).toHaveCount(0)
    await expect(page.locator('main')).not.toContainText('Coming soon')
    await expect(page.locator('[data-privacy] h2 + p')).toHaveText('The audio stays on your PC, unless you paste your recording somewhere yourself.')
    await expect(page.locator('[data-stack-note]')).toHaveText('The download is the native app, new in 0.22. It replaces the earlier Tauri build.')
    // The page only: nothing on it says it is a preview.
    expect(await page.locator('main').innerText()).not.toMatch(/preview(?! it)/i)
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

test('the live page has none of it yet', async ({ page }) => {
  await page.goto('/builds/scribe')
  await expect(page.locator('[data-headline]')).toHaveText('Talk in any app. It types for you.')
  await expect(page.locator('[data-voice-controls], [data-voice-paste], [data-voice-feature]')).toHaveCount(0)
  await expect(page.locator('[data-coming]')).toContainText('Voice paste')
})
