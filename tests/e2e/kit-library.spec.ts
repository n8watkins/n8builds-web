import { expect, test, type Page } from '@playwright/test'

// The component library at /kit/components (owner, 2026-12-20: delivered the way Manaburn's library is):
// one stage, the examples beside it, variations held in the address, Replay and Reset, and a mix. Every stage runs
// the component the site itself uses. Since 2026-12-22 it is a full-screen tool of its own, with Components and Motion
// as its two sides: the page never scrolls, only its panels do. Public since 2026-12-27; the owner's notes are only on
// the unlisted /preview/components.

const stage = (page: Page) => page.locator('[data-kit-stage]').first()
const control = (page: Page, key: string) => page.locator(`[data-control="${key}"]`)
const pick = (page: Page, key: string, option: string) => control(page, key).getByRole('radio', { name: option, exact: true }).click()
const hash = (page: Page) => page.evaluate(() => location.hash)
/** Opens the library and waits until it has read this browser's notes, so the first tap counts. */
async function visit(page: Page, url: string) {
  await page.goto(url)
  await expect(page.locator('[data-kit-ready]')).toHaveCount(1)
  // Only a dev server has it: its own corner button, over the phone's bar.
  await page.addStyleTag({ content: 'nextjs-portal { display: none }' })
}
const COMPONENTS = ['Lit button', 'Tabs that play', 'Tool card', 'Section heading', 'Flow diagram', 'Main button', 'Empty result', 'Not found']
const MOTION = ['Build loop', 'Live dots', 'Working icons', 'Fade up', 'Press', 'Sending', 'Wait and recovery', 'Block progress']
const title = (page: Page) => page.getByRole('heading', { level: 1 })
const side = (page: Page, name: 'Components' | 'Motion') => page.getByRole('navigation', { name: 'Library' }).getByRole('link', { name, exact: true })
const list = (page: Page) => page.getByRole('navigation', { name: 'Examples' })
/** A side's list of examples: beside the stage on a wide screen, behind "Browse" below that. */
async function openList(page: Page) {
  const browse = page.getByRole('button', { name: 'Browse' })
  if ((await browse.isVisible()) && (await browse.getAttribute('aria-expanded')) === 'false') await browse.click()
  return list(page)
}
async function openFromList(page: Page, name: string) {
  const at = side(page, MOTION.includes(name) ? 'Motion' : 'Components')
  if (!(await at.getAttribute('aria-current'))) await at.click()
  await (await openList(page)).getByRole('link', { name, exact: true }).click()
}

/** The buttons, waits and errors (owner, 2026-12-21). */
const WAITS = ['main-button', 'empty-result', 'not-found', 'press', 'sending', 'recovery', 'block-progress']

test.describe('buttons, waits and errors', () => {
  const button = (page: Page) => stage(page).locator('[data-main-button]')
  const chip = (page: Page, step: string) => stage(page).locator(`[data-step="${step}"]`)

  test('the main button keeps its width through every state, and stays focusable', async ({ page }) => {
    await visit(page, '/kit/components#main-button')
    const width = async () => (await button(page).boundingBox())!.width
    const ready = await width()
    await expect(button(page)).toHaveAccessibleName('Send message')
    for (const [state, name] of [
      ['Busy', 'Sending'],
      ['Done', 'Sent'],
      ['Failed', 'Try again'],
    ]) {
      await pick(page, 'state', state)
      await expect(button(page)).toHaveAccessibleName(name)
      expect(await width(), state).toBe(ready)
    }
    // Failed has an icon and words, not only a color.
    await expect(button(page).locator('[data-shown] svg')).toBeVisible()
    await expect(stage(page).getByRole('status')).toHaveText('Not sent. Try again')

    // Pressing it sends, moving the variation with it, and the focus stays on it.
    await button(page).focus()
    await page.keyboard.press('Enter')
    await expect(button(page)).toHaveAttribute('aria-busy', 'true')
    await expect(control(page, 'state').getByRole('radio', { name: 'Busy' })).toBeChecked()
    await expect(button(page)).toHaveAccessibleName('Sent')
    await expect(button(page)).toBeFocused()

    await pick(page, 'state', 'Ready')
    await pick(page, 'icon', 'Hidden')
    await expect(button(page).locator('[data-shown] svg')).toHaveCount(0)
    const fill = () => button(page).locator('> span').evaluate((el) => getComputedStyle(el).backgroundColor)
    const primary = await fill()
    await pick(page, 'kind', 'Quiet')
    expect(await fill()).not.toBe(primary)
  })

  test('a state picked while it sends is not overwritten', async ({ page }) => {
    await visit(page, '/kit/components#main-button')
    await button(page).click()
    await pick(page, 'state', 'Failed')
    await page.waitForTimeout(2000)
    await expect(button(page)).toHaveAccessibleName('Try again')
  })

  test('nothing found and not found: one line, one way out, and the dino', async ({ page }) => {
    await visit(page, '/kit/components#empty-result')
    await expect(stage(page).getByRole('status')).toHaveText('No notes match “webhooks”.')
    await expect(stage(page).locator('[data-looking-dino]')).toHaveCount(1)
    await expect(button(page)).toHaveAccessibleName('Show all notes')
    await pick(page, 'why', 'Nothing yet')
    await expect(stage(page).getByRole('status')).toHaveText('No notes here yet.')
    await expect(button(page)).toHaveAccessibleName('See the build log')

    await page.goto('/kit/components#not-found')
    await expect(stage(page).getByRole('heading')).toHaveAccessibleName('404. Nothing in the lab at this address')
    await expect(stage(page).getByText('404', { exact: true })).toHaveCount(0)
    await pick(page, 'number', 'Whole')
    await expect(stage(page).getByText('404', { exact: true })).toBeVisible()
    // The way out is off in here.
    await stage(page).getByRole('link', { name: 'Back to n8builds' }).click()
    await expect(page).toHaveURL(/kit\/components/)
  })

  test('a finger presses each control down, a quick tap shows it, and a scroll lets go', async ({ browser }) => {
    const context = await browser.newContext({ hasTouch: true, viewport: { width: 390, height: 844 } })
    const page = await context.newPage()
    for (const [name, depth] of [
      ['Button', '2px'],
      ['Icon', '3px'],
      ['Pill', '1px'],
    ]) {
      const strength = { '2px': 'Standard', '3px': 'Firm', '1px': 'Light' }[depth]
      await visit(page, `/kit/components#press?control=${name}&strength=${strength}`)
      const target = stage(page).getByRole('button').first()
      const face = target.locator('> span')
      const at = () => face.evaluate((el) => getComputedStyle(el).translate)
      const touch = (type: string) => target.dispatchEvent(type, { pointerType: 'touch', button: 0, bubbles: true })
      await touch('pointerdown')
      await expect.poll(at).toBe(`0px ${depth}`)
      await touch('pointercancel')
      await expect(target).not.toHaveAttribute('data-pressed')
      await expect.poll(at).toBe('none')
      // A real tap, however short, holds the press long enough to see.
      const held = target.evaluate(
        (el) =>
          new Promise<number>((done) => {
            let from = 0
            new MutationObserver(() => {
              if (el.hasAttribute('data-pressed')) from = performance.now()
              else done(performance.now() - from)
            }).observe(el, { attributeFilter: ['data-pressed'] })
          }),
      )
      await target.tap()
      expect(await held).toBeGreaterThan(110)
      if (name !== 'Button') await expect(target).toHaveAttribute('aria-pressed', 'true')
    }
    await context.close()
  })

  test('sending goes round until the answer, short or long, then settles at ship', async ({ page }) => {
    await visit(page, '/kit/components#sending?wait=0.3+s')
    await expect(stage(page).getByRole('status')).toHaveText('Sent. I will reply by email.')
    await expect(chip(page, 'ship')).toHaveAttribute('data-look', 'done')

    await pick(page, 'wait', '10 s')
    await expect(chip(page, 'ship')).toHaveAttribute('data-look', 'on')
    // Round again, still not claiming to be further along.
    await expect(chip(page, 'prompt')).toHaveAttribute('data-look', 'on')
    await expect(stage(page)).not.toContainText('%')
    await expect(stage(page).getByRole('status')).toHaveText('Still sending. This is taking longer than usual.', { timeout: 9000 })
    await expect(chip(page, 'ship')).toHaveAttribute('data-look', 'done', { timeout: 9000 })
  })

  test('sending: failed, then Try again, then sent, with the focus kept and one alert', async ({ page }) => {
    await visit(page, '/kit/components#sending?outcome=Failed&wait=0.3+s')
    const alert = stage(page).getByRole('alert')
    await expect(alert).toContainText('Not sent')
    await expect(alert).toContainText('Your message is still here')
    await expect(chip(page, 'ship')).toHaveAttribute('data-look', 'failed')
    await expect(chip(page, 'ship').locator('svg')).toHaveCount(1)
    await expect(stage(page).getByRole('status')).toHaveText('')
    await button(page).focus()
    await page.keyboard.press('Enter')
    await expect(alert).toHaveText('')
    await expect(chip(page, 'ship')).toHaveAttribute('data-look', 'done')
    await expect(stage(page).getByRole('status')).toHaveText('Sent. I will reply by email.')
    await expect(button(page)).toBeFocused()
  })

  test('recovery stops at the step that failed and carries on from it', async ({ page }) => {
    await visit(page, '/kit/components#recovery?retry=Fails+once+more')
    const alert = stage(page).getByRole('alert')
    await expect(alert).toContainText('Stopped at build')
    await expect(chip(page, 'prompt')).toHaveAttribute('data-look', 'lit')
    await expect(chip(page, 'ship')).toHaveAttribute('data-look', 'idle')
    const height = (await stage(page).boundingBox())!.height
    // From here on, prompt must never be the step it is on again.
    await chip(page, 'prompt').evaluate((el) => {
      new MutationObserver(() => el.getAttribute('data-look') === 'on' && document.body.setAttribute('data-went-back', '')).observe(el, { attributeFilter: ['data-look'] })
    })
    await button(page).click()
    await expect(chip(page, 'build')).toHaveAttribute('data-look', 'on')
    // The second failure also gives another way through.
    await expect(alert.getByRole('link', { name: 'contact@n8builds.dev' })).toBeVisible()
    await button(page).click()
    await expect(stage(page).getByRole('status')).toHaveText('Sent. I will reply by email.')
    await expect(page.locator('body')).not.toHaveAttribute('data-went-back')
    expect(Math.abs((await stage(page).boundingBox())!.height - height)).toBeLessThanOrEqual(1)

    await pick(page, 'stop', 'Prompt')
    await expect(alert).toContainText('Stopped at prompt')
  })

  test('the progress bar says its amount, and a full one says it is ready', async ({ page }) => {
    await visit(page, '/kit/components#block-progress')
    const bar = stage(page).getByRole('progressbar', { name: 'Loading the demo' })
    await expect(bar).toHaveAttribute('aria-valuenow', '42')
    await visit(page, '/kit/components#block-progress?amount=7')
    await expect(bar).toHaveAttribute('aria-valuenow', '7')
    await expect(stage(page)).toContainText('7%')
    await control(page, 'amount').getByRole('slider').focus()
    await page.keyboard.press('End')
    await expect(bar).toHaveAttribute('aria-valuenow', '100')
    await expect(stage(page).getByRole('status')).toHaveText('Ready')
    await page.getByRole('button', { name: 'Replay' }).click()
    await expect(bar).toHaveAttribute('aria-valuenow', '100')
  })

  test('reduced motion: the answer still shows, whole and still', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await visit(page, '/kit/components#sending?outcome=Failed&wait=0.3+s')
    await expect(stage(page).getByRole('alert')).toContainText('Not sent')
    await button(page).click()
    await expect(chip(page, 'ship')).toHaveAttribute('data-look', 'done')
    await visit(page, '/kit/components#press')
    await button(page).dispatchEvent('pointerdown', { button: 0, bubbles: true })
    await expect(button(page)).toHaveAttribute('data-pressed', '')
    expect(await button(page).locator('> span').evaluate((el) => [getComputedStyle(el).translate, getComputedStyle(el, '::after').opacity])).toEqual(['none', '1'])
  })

  test('scrolled out of view, the light holds still', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 500 })
    await visit(page, '/kit/components#sending?wait=10+s')
    const run = stage(page).locator('[data-light-run]')
    await expect(run).not.toHaveAttribute('data-still')
    await stage(page).evaluate((el) => {
      // The stage stays in view by itself, so it is let go first.
      el.style.position = 'static'
      document.querySelector('main')!.scrollTo({ top: 9999, behavior: 'instant' })
    })
    await expect(run).toHaveAttribute('data-still', 'true')
    // Polled: a busy browser pauses the animations a moment after the attribute that asks for it.
    await expect.poll(() => run.evaluate((el) => el.getAnimations({ subtree: true }).filter((a) => a.playState === 'running').length)).toBe(0)
  })
})

test.describe('component library', () => {
  test('lists every example under its side, and runs the first one', async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    await visit(page, '/kit/components')
    await expect(page).toHaveTitle('Components and motion | n8builds kit')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Lit button')
    await expect(stage(page).locator('[data-lit-button]')).toHaveCount(1)
    await expect((await openList(page)).getByRole('link')).toHaveText(COMPONENTS)
    await side(page, 'Motion').click()
    await expect(title(page)).toHaveText('Build loop')
    await expect(list(page).getByRole('link')).toHaveText(MOTION)
    expect(errors).toEqual([])
  })

  test('each side opens where it was left, and the address says so', async ({ page }) => {
    await visit(page, '/kit/components')
    await expect(side(page, 'Components')).toHaveAttribute('aria-current', 'true')
    await openFromList(page, 'Tabs that play')
    await pick(page, 'spring', 'Loose')
    await side(page, 'Motion').click()
    await expect(side(page, 'Motion')).toHaveAttribute('aria-current', 'true')
    await expect(side(page, 'Components')).not.toHaveAttribute('aria-current')
    await expect.poll(() => hash(page)).toBe('#build-loop')
    await page.getByRole('button', { name: 'Next example' }).click()
    await expect.poll(() => hash(page)).toBe('#live-dots')
    await side(page, 'Components').click()
    await expect.poll(() => hash(page)).toBe('#tabs?spring=Loose')
    await side(page, 'Motion').click()
    await expect(title(page)).toHaveText('Live dots')
    await page.goBack()
    await expect(title(page)).toHaveText('Tabs that play')
    await expect(side(page, 'Components')).toHaveAttribute('aria-current', 'true')
    // Previous and Next go round within the side.
    await visit(page, '/kit/components#build-loop')
    await page.getByRole('button', { name: 'Previous example' }).click()
    await expect(title(page)).toHaveText('Block progress')
  })

  test('has its own header and none of the site around it, and the cover opens the right side', async ({ page }) => {
    await page.goto('/kit')
    await page.getByRole('main').getByRole('link', { name: 'Motion' }).click()
    await expect(title(page)).toHaveText('Build loop')
    await expect(side(page, 'Motion')).toHaveAttribute('aria-current', 'true')
    await expect(page.locator('[data-site-footer]')).toBeHidden()
    await expect(page.getByRole('banner')).toHaveCount(1)
    await expect(page.locator('h1')).toHaveCount(1)
    await page.getByRole('banner').getByRole('link', { name: 'n8builds kit' }).click()
    await expect(page).toHaveURL(/\/kit$/)
    await page.getByRole('main').getByRole('link', { name: 'Components' }).click()
    await expect(title(page)).toHaveText('Lit button')
    await expect(side(page, 'Components')).toHaveAttribute('aria-current', 'true')
  })

  test('the skip link goes past the list to the example', async ({ page, isMobile }) => {
    test.skip(isMobile, 'keyboard')
    await visit(page, '/kit/components#tabs')
    await page.keyboard.press('Tab')
    await expect(page.getByRole('link', { name: 'Skip to main content' })).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(page.locator('main')).toBeFocused()
    // It is not an example's address, so the one on stage stays.
    await expect(title(page)).toHaveText('Tabs that play')
  })

  test('on a phone, Browse opens the list over the example, and Escape or a pick closes it', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await visit(page, '/kit/components#tabs')
    const browse = page.getByRole('button', { name: 'Browse' })
    await expect(list(page)).toHaveCount(0)
    await browse.click()
    await expect(list(page).getByRole('link', { name: 'Tabs that play' })).toBeFocused()
    await expect(page.locator('main')).toHaveAttribute('inert')
    // Its side can be switched while it is open.
    await side(page, 'Motion').click()
    await expect(list(page).getByRole('link')).toHaveText(MOTION)
    await page.keyboard.press('Escape')
    await expect(list(page)).toHaveCount(0)
    await expect(browse).toBeFocused()
    await browse.click()
    await list(page).getByRole('link', { name: 'Press' }).click()
    await expect(list(page)).toHaveCount(0)
    await expect(title(page)).toHaveText('Press')
    await expect(title(page)).toBeFocused()
    // A press beside it closes it too.
    await browse.click()
    await page.mouse.click(200, 120)
    await expect(list(page)).toHaveCount(0)
  })

  test('a variation changes the real component at once and is written into the address', async ({ page }) => {
    await visit(page, '/kit/components#tabs')
    const tabs = stage(page).locator('[data-play-tabs]')
    await pick(page, 'tab', 'Roofing')
    await expect(tabs.getByRole('button', { name: 'Roofing' })).toHaveAttribute('aria-current', 'true')
    await pick(page, 'spring', 'Loose')
    await expect.poll(() => hash(page)).toBe('#tabs?tab=Roofing&spring=Loose')
    // Pressing a tab on the stage moves the variation too.
    await tabs.getByRole('button', { name: 'HVAC' }).click()
    await expect(control(page, 'tab').getByRole('radio', { name: 'HVAC' })).toBeChecked()
    await expect.poll(() => hash(page)).toBe('#tabs?tab=HVAC&spring=Loose')
    // Reset goes back to the defaults.
    await page.getByRole('button', { name: 'Reset' }).click()
    await expect.poll(() => hash(page)).toBe('#tabs')
    await expect(tabs.getByRole('button', { name: 'Pool' })).toHaveAttribute('aria-current', 'true')
  })

  test('a link opened cold shows exactly what it holds, and a bad one falls back to the defaults', async ({ page }) => {
    await visit(page, '/kit/components#live-dots?who=Logo&currents=Calm')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Live dots')
    await expect(stage(page).locator('[data-live-dots]')).toHaveAttribute('data-live-dots', 'logo')
    await expect(control(page, 'currents').getByRole('radio', { name: 'Calm' })).toBeChecked()

    await visit(page, '/kit/components#lit-button?label=Nope&lift=abc&extra=1')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Lit button')
    await expect.poll(() => hash(page)).toBe('#lit-button')
    await visit(page, '/kit/components#lit-button?lift=99')
    await expect.poll(() => hash(page)).toBe('#lit-button?lift=8')
    await visit(page, '/kit/components#no-such-thing')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Lit button')
  })

  test('Back and Forward step through the examples looked at, with their variations', async ({ page }) => {
    await visit(page, '/kit/components')
    await openFromList(page, 'Working icons')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Working icons')
    await pick(page, 'icon', 'Hammer')
    await openFromList(page, 'Build loop')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Build loop')
    await page.goBack()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Working icons')
    await expect(control(page, 'icon').getByRole('radio', { name: 'Hammer' })).toBeChecked()
    await expect(stage(page).locator('.part-icon-hammer, svg.part-icon')).toHaveCount(1)
    await page.goForward()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Build loop')
  })

  test('Replay runs the motion again; spamming it or switching mid-way leaves no error', async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    await visit(page, '/kit/components#lit-button')
    const replay = page.getByRole('button', { name: 'Replay' })
    await replay.click()
    await expect(stage(page).locator('[data-lit-button]')).toHaveAttribute('data-held', '')
    await expect(stage(page).locator('[data-lit-button]')).not.toHaveAttribute('data-held', '', { timeout: 3000 })

    await visit(page, '/kit/components#tool-card?tool=release-kit')
    const card = stage(page).locator('article#release-kit')
    await replay.click()
    await expect(card).toHaveAttribute('data-lit', '')
    for (let i = 0; i < 12; i++) await replay.click({ delay: 10 })
    for (const id of ['tabs', 'build-loop', 'live-dots', 'fade-up', 'section-heading']) {
      await page.evaluate((h) => (location.hash = h), id)
      await replay.click()
      await replay.click()
    }
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Section heading')
    expect(errors).toEqual([])
  })

  test("the tool card's light goes round and its icon answers", async ({ page }) => {
    await visit(page, '/kit/components#tool-card?tool=release-kit')
    const card = stage(page).locator('article#release-kit')
    await page.getByRole('button', { name: 'Replay' }).click()
    await expect(card).toHaveAttribute('data-lit', '')
    const moving = await card.evaluate((el) => [getComputedStyle(el, '::before').animationName, getComputedStyle(el.querySelector('[data-tool-mark] svg')!).animationName])
    expect(moving).toEqual(['card-light', 'tag-swing'])
  })

  test('who is in the dots follows the buttons and the variation, and Manaburn is credited', async ({ page }) => {
    await visit(page, '/kit/components#live-dots')
    const dots = stage(page).locator('[data-live-dots]')
    await expect(dots).toHaveAttribute('data-live-dots', 'dino')
    const painted = () =>
      dots.locator('canvas').last().evaluate((c: HTMLCanvasElement) => c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data.some((v, i) => i % 4 === 3 && v > 0))
    await dots.getByRole('button', { name: 'The n8 logo' }).click()
    await expect(dots).toHaveAttribute('data-live-dots', 'logo')
    await expect(control(page, 'who').getByRole('radio', { name: 'Logo' })).toBeChecked()
    await expect.poll(painted).toBe(true)
    await pick(page, 'who', 'Light')
    await expect(dots).toHaveAttribute('data-live-dots', 'light')
    await expect.poll(painted).toBe(true)
    await expect(dots.getByRole('link', { name: /Manaburn/ })).toHaveAttribute('href', 'https://manaburn.mistystep.io/')
    await expect(dots.getByRole('link', { name: /Misty Step/ })).toHaveAttribute('href', 'https://mistystep.io/')
  })

  test('the lit button lifts by the height picked', async ({ page }) => {
    await visit(page, '/kit/components#lit-button?lift=7')
    const face = stage(page).locator('[data-lit-button] > span')
    await page.getByRole('button', { name: 'Replay' }).click()
    await expect.poll(() => face.evaluate((el) => getComputedStyle(el).translate)).toBe('0px -7px')
  })

  test('visitors get no notes panel, and an old vote in this browser is neither shown nor touched', async ({ page }) => {
    const saved = JSON.stringify({ 'lit-button': { vote: 'Keep', body: 'mine', values: { lift: '3' } } })
    await page.addInitScript((notes) => localStorage.setItem('n8builds.kit.notes.1', notes), saved)
    await visit(page, '/kit/components#lit-button')
    await expect(page.getByRole('heading', { name: 'Variations' })).toBeVisible()
    await expect(page.getByText(/your take|notes/i).filter({ visible: true })).toHaveCount(0)
    await expect(page.locator('[data-kit-take], dialog, textarea')).toHaveCount(0)
    await expect((await openList(page)).getByRole('link', { name: 'Lit button' })).toHaveText('Lit button')
    expect(await page.evaluate(() => localStorage.getItem('n8builds.kit.notes.1'))).toBe(saved)
  })

  test('Keep, Refine or Drop and a note are kept in this browser, and the copied notes explain themselves', async ({ page }) => {
    // Only Chromium lets a test read the clipboard, so what the page writes to it is caught instead.
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'clipboard', {
        value: { writeText: async (text: string) => void document.documentElement.setAttribute('data-copied', text) },
      })
    })
    await visit(page, '/preview/components#tabs?spring=Loose')
    const take = page.locator('[data-kit-take]')
    await take.getByRole('button', { name: 'Refine' }).click()
    await expect(take.getByRole('button', { name: 'Refine' })).toHaveAttribute('aria-pressed', 'true')
    await take.getByRole('textbox').fill('Loose is close; a touch less bounce')
    await page.reload()
    await expect(take.getByRole('button', { name: 'Refine' })).toHaveAttribute('aria-pressed', 'true')
    await expect(take.getByRole('textbox')).toHaveValue('Loose is close; a touch less bounce')

    await page.getByRole('button', { name: /^Notes/ }).filter({ visible: true }).click()
    const dialog = page.getByRole('dialog', { name: 'Your notes' })
    await expect(dialog.locator('[data-note="tabs"]')).toContainText('Spring: Loose')
    await dialog.getByRole('button', { name: 'Copy all notes' }).click()
    const copied = page.locator('html')
    await expect(copied).toHaveAttribute('data-copied', /./)
    const text = await copied.getAttribute('data-copied')
    expect(text).toContain('Keep = use it as it is. Refine = keep it, but change what the note says. Drop = leave it out.')
    expect(text).toContain('1. Tabs that play: Refine')
    expect(text).toContain('Settings: Tab: Pool, Spring: Loose')
    expect(text).toContain('Note: Loose is close; a touch less bounce')
    expect(text).toMatch(/Link: http\S+\/preview\/components#tabs\?spring=Loose/)
    // Its link opens the example as it was.
    await dialog.getByRole('link', { name: 'Tabs that play' }).click()
    await expect(dialog).toBeHidden()
    await expect.poll(() => hash(page)).toBe('#tabs?spring=Loose')
  })

  test('votes and notes saved before the library had its own screen are still there', async ({ page }) => {
    const saved = { tabs: { vote: 'Keep', body: 'love the spring', values: { tab: 'Roofing', spring: 'Loose' } }, press: { vote: 'Drop', body: '', values: { control: 'Icon', strength: 'Standard' } } }
    await page.addInitScript((notes) => localStorage.setItem('n8builds.kit.notes.1', notes), JSON.stringify(saved))
    await visit(page, '/preview/components#tabs?tab=Roofing&spring=Loose')
    const take = page.locator('[data-kit-take]')
    await expect(take.getByRole('button', { name: 'Keep' })).toHaveAttribute('aria-pressed', 'true')
    await expect(take.getByRole('textbox')).toHaveValue('love the spring')
    await expect(page.getByRole('button', { name: /^Notes/ })).toHaveText('Notes 2')
    await side(page, 'Motion').click()
    await expect((await openList(page)).getByRole('link', { name: 'Press' })).toContainText('Drop')
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('n8builds.kit.notes.1')!))).toEqual(saved)
  })

  test('with storage blocked, notes still work for the tab and say they will not last', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(window, 'localStorage', {
        get() {
          throw new DOMException('blocked', 'SecurityError')
        },
      })
    })
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    await visit(page, '/preview/components#build-loop')
    const take = page.locator('[data-kit-take]')
    await take.getByRole('button', { name: 'Keep' }).click()
    await expect(take.getByRole('button', { name: 'Keep' })).toHaveAttribute('aria-pressed', 'true')
    await expect(take).toContainText('Kept in this tab only')
    expect(errors).toEqual([])
  })

  test('Add to mix pins examples with their variations and shows them together', async ({ page }) => {
    await visit(page, '/kit/components#tabs?tab=Roofing')
    await page.getByRole('button', { name: 'Add to mix' }).click()
    await expect(page.getByRole('button', { name: 'Remove from mix' })).toBeVisible()
    await openFromList(page, 'Lit button')
    await pick(page, 'label', 'Notes')
    await page.getByRole('button', { name: 'Add to mix' }).click()
    await page.getByRole('link', { name: /^Mix/ }).filter({ visible: true }).click()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Your mix')
    await expect.poll(() => hash(page)).toBe('#mix?tabs=tab%3DRoofing&lit-button=label%3DNotes')
    await expect(page.locator('[data-kit-stage="tabs"] [data-play-tabs] [aria-current="true"]')).toHaveText('Roofing')
    await expect(page.locator('[data-kit-stage="lit-button"] [data-lit-button]')).toHaveText('Read all notes')
    // A mix link opened cold shows the same board.
    const link = page.url()
    const fresh = await page.context().newPage()
    await visit(fresh, link)
    await expect(fresh.locator('[data-kit-stage]')).toHaveCount(2)
    await fresh.getByRole('button', { name: 'Remove Tabs that play from the mix' }).click()
    await expect(fresh.locator('[data-kit-stage]')).toHaveCount(1)
    await expect.poll(() => fresh.evaluate(() => location.hash)).toBe('#mix?lit-button=label%3DNotes')
  })

  test('under reduced motion nothing plays, and Replay shows the end state', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await visit(page, '/kit/components#live-dots')
    const canvas = stage(page).locator('[data-live-dots] canvas').last()
    const shot = () => canvas.evaluate((c: HTMLCanvasElement) => c.toDataURL())
    await expect.poll(async () => (await shot()).length).toBeGreaterThan(2000)
    const first = await shot()
    await page.waitForTimeout(400)
    expect(await shot()).toBe(first)

    for (const id of ['tabs?tab=Roofing', 'build-loop', 'tool-card', 'working-icons?icon=Hammer', 'section-heading']) {
      await page.evaluate((h) => (location.hash = h), id)
      await page.getByRole('button', { name: 'Replay' }).click()
      await page.waitForTimeout(100)
      const running = await stage(page).evaluate((el) => el.getAnimations({ subtree: true }).filter((a) => a.playState === 'running').length)
      expect(running, id).toBe(0)
    }
    for (const id of ['main-button?state=Busy', 'empty-result', 'not-found', 'sending?wait=10+s', 'recovery', 'block-progress']) {
      await page.evaluate((h) => (location.hash = h), id)
      await page.getByRole('button', { name: 'Replay' }).click()
      await page.waitForTimeout(100)
      const running = await stage(page).evaluate((el) => el.getAnimations({ subtree: true }).filter((a) => a.playState === 'running').length)
      expect(running, id).toBe(0)
    }
    await page.evaluate(() => (location.hash = 'fade-up'))
    await page.getByRole('button', { name: 'Replay' }).click()
    await expect(stage(page).locator('.reveal').first()).toHaveCSS('opacity', '1')
  })

  test('every control is reached by the keyboard, with a visible focus ring', async ({ page, isMobile }) => {
    test.skip(isMobile, 'keyboard')
    await visit(page, '/kit/components#tabs')
    await control(page, 'tab').getByRole('radio', { name: 'Pool' }).focus()
    await page.keyboard.press('ArrowRight')
    await expect(control(page, 'tab').getByRole('radio', { name: 'HVAC' })).toBeChecked()
    await expect.poll(() => hash(page)).toBe('#tabs?tab=HVAC')
    const ring = await control(page, 'tab').locator('input:checked + span').evaluate((el) => getComputedStyle(el).outlineStyle)
    expect(ring).toBe('solid')
    await page.getByRole('button', { name: 'Replay' }).focus()
    await page.keyboard.press('Enter')
    await expect(page.getByRole('button', { name: 'Replay' })).toBeFocused()
  })

  for (const [width, height] of [
    [390, 844],
    [320, 568],
    [844, 390],
    [667, 375],
    [820, 1180],
    [1024, 768],
    [1366, 768],
    [2490, 1250],
  ]) {
    test(`one screen: nothing runs off it, the stage stays, and taps are big enough, at ${width}x${height}`, async ({ page }) => {
      await page.setViewportSize({ width, height })
      for (const id of ['tabs', 'tool-card', 'live-dots', 'flow-diagram', 'section-heading?section=People', ...WAITS]) {
        await visit(page, `/kit/components#${id}`)
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
        // The page fills the screen exactly, and nothing in it is wider than its place.
        expect(await page.evaluate(() => [document.documentElement.scrollWidth - innerWidth, document.documentElement.scrollHeight - innerHeight]), id).toEqual([0, 0])
        const wider = await page.locator('main, [data-kit-stage] > div:first-child').evaluateAll((all) => all.filter((el) => el.scrollWidth > el.clientWidth).length)
        expect(wider, id).toBe(0)
        const run = await page.locator('header, [data-kit-bar]').evaluateAll((all) => all.filter((el) => el.scrollWidth > el.clientWidth).length)
        expect(run, id).toBe(0)
        // At the end of its settings, the whole stage is still on the screen.
        await page.locator('main').evaluate((el) => el.scrollTo({ top: el.scrollHeight, behavior: 'instant' }))
        const box = (await stage(page).boundingBox())!
        expect(box.y, id).toBeGreaterThanOrEqual(44)
        expect(box.y + box.height, id).toBeLessThanOrEqual(height)
        const small = await page.locator('[data-kit-header] :is(a, button), [data-kit-bar] :is(a, button), main [data-kit-stage] ~ div button, main fieldset[data-control] label, [data-kit-take] button, [data-kit-stage] > div:last-child > *').evaluateAll((all) =>
          all
            .filter((el) => (el as HTMLElement).offsetParent)
            .filter((el) => {
              const r = el.getBoundingClientRect()
              return r.height < 44 || r.width < 44
            })
            .map((el) => el.textContent),
        )
        expect(small, id).toEqual([])
      }
    })
  }
})

test("on a phone the bar and the stage's buttons each stay on one line, and sideways the settings sit beside the stage", async ({ page }) => {
  const tops = (selector: string) =>
    page.locator(selector).evaluateAll((all) => [...new Set(all.filter((el) => (el as HTMLElement).offsetParent).map((el) => Math.round(el.getBoundingClientRect().top)))])
  for (const [width, height] of [
    [320, 568],
    [667, 375],
  ]) {
    await page.setViewportSize({ width, height })
    await visit(page, '/kit/components#tabs')
    expect(await tops('[data-kit-bar] :is(a, button), [data-kit-header] div :is(a, button)'), `bar at ${width}`).toHaveLength(1)
    const foot = '[data-kit-stage] > div:last-child > *'
    expect(await tops(foot), `foot at ${width}`).toHaveLength(1)
    await page.getByRole('button', { name: 'Add to mix' }).click()
    expect(await tops(foot), `foot, pinned, at ${width}`).toHaveLength(1)
    await page.getByRole('button', { name: 'Remove from mix' }).click()
    // No tab is cut off by the stage's edge.
    const cut = await stage(page).evaluate((el) => [...el.querySelectorAll('[data-play-tabs] button')].filter((b) => b.getBoundingClientRect().right > el.getBoundingClientRect().right - 8).length)
    expect(cut, `tabs cut at ${width}`).toBe(0)
  }
  const box = (await stage(page).boundingBox())!
  expect(box.y + box.height).toBeLessThanOrEqual(375)
  expect((await title(page).boundingBox())!.x).toBeGreaterThanOrEqual(box.x + box.width)
})

test('the homepage preview has the picked effects; the home page has only the playing tabs so far', async ({ page }) => {
  await page.goto('/preview/wire')
  await expect(page.locator('#now [data-play-tabs] button')).toHaveCount(4)
  await expect(page.locator('#notions [data-lit-button], [data-lit-button][href="/builds"]')).toHaveCount(2)
  await expect(page.locator('[data-site-footer] [data-live-dots="dino"]')).toHaveCount(1)
  await page.goto('/')
  await expect(page.locator('#home')).toBeVisible()
  await expect(page.locator('#now [data-play-tabs] button')).toHaveCount(4)
  await expect(page.locator('[data-lit-button], [data-live-dots], [data-lit]')).toHaveCount(0)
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
