import { expect, test, type Page } from '@playwright/test'

// The component library at /preview/components (owner, 2026-12-20: delivered the way Manaburn's library is):
// one stage, the examples beside it, variations held in the address, Replay and Reset, notes kept in this
// browser, and a mix. Every stage runs the component the site itself uses.

const stage = (page: Page) => page.locator('[data-kit-stage]').first()
const control = (page: Page, key: string) => page.locator(`[data-control="${key}"]`)
const pick = (page: Page, key: string, option: string) => control(page, key).getByRole('radio', { name: option, exact: true }).click()
const hash = (page: Page) => page.evaluate(() => location.hash)
/** Opens the library and waits until it has read this browser's notes, so the first tap counts. */
async function visit(page: Page, url: string) {
  await page.goto(url)
  await expect(page.locator('[data-kit-ready]')).toHaveCount(1)
}
/** The list of examples: beside the stage on a wide screen, behind "Browse library" below that. */
async function openFromList(page: Page, name: string) {
  const browse = page.getByRole('button', { name: 'Browse library' })
  if (await browse.isVisible()) await browse.click()
  await page.getByRole('navigation', { name: 'Examples' }).filter({ visible: true }).getByRole('link', { name, exact: true }).click()
}

test.describe('component library', () => {
  test('is unlisted, lists every example, and runs the first one', async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    await visit(page, '/preview/components')
    await expect(page).toHaveTitle('Components | n8builds')
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Lit button')
    await expect(stage(page).locator('[data-lit-button]')).toHaveCount(1)
    const names = ['Lit button', 'Tabs that play', 'Tool card', 'Section heading', 'Flow diagram', 'Build loop', 'Live dots', 'Working icons', 'Fade up']
    await expect(page.getByRole('navigation', { name: 'Examples' }).first().getByRole('link')).toHaveText(names)
    expect(errors).toEqual([])
  })

  test('a variation changes the real component at once and is written into the address', async ({ page }) => {
    await visit(page, '/preview/components#tabs')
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
    await visit(page, '/preview/components#live-dots?who=Logo&currents=Calm')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Live dots')
    await expect(stage(page).locator('[data-live-dots]')).toHaveAttribute('data-live-dots', 'logo')
    await expect(control(page, 'currents').getByRole('radio', { name: 'Calm' })).toBeChecked()

    await visit(page, '/preview/components#lit-button?label=Nope&lift=abc&extra=1')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Lit button')
    await expect.poll(() => hash(page)).toBe('#lit-button')
    await visit(page, '/preview/components#lit-button?lift=99')
    await expect.poll(() => hash(page)).toBe('#lit-button?lift=8')
    await visit(page, '/preview/components#no-such-thing')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Lit button')
  })

  test('Back and Forward step through the examples looked at, with their variations', async ({ page }) => {
    await visit(page, '/preview/components')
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
    await visit(page, '/preview/components#lit-button')
    const replay = page.getByRole('button', { name: 'Replay' })
    await replay.click()
    await expect(stage(page).locator('[data-lit-button]')).toHaveAttribute('data-held', '')
    await expect(stage(page).locator('[data-lit-button]')).not.toHaveAttribute('data-held', '', { timeout: 3000 })

    await visit(page, '/preview/components#tool-card?tool=release-kit')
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
    await visit(page, '/preview/components#tool-card?tool=release-kit')
    const card = stage(page).locator('article#release-kit')
    await page.getByRole('button', { name: 'Replay' }).click()
    await expect(card).toHaveAttribute('data-lit', '')
    const moving = await card.evaluate((el) => [getComputedStyle(el, '::before').animationName, getComputedStyle(el.querySelector('[data-tool-mark] svg')!).animationName])
    expect(moving).toEqual(['card-light', 'tag-swing'])
  })

  test('who is in the dots follows the buttons and the variation, and Manaburn is credited', async ({ page }) => {
    await visit(page, '/preview/components#live-dots')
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
    await visit(page, '/preview/components#lit-button?lift=7')
    const face = stage(page).locator('[data-lit-button] > span')
    await page.getByRole('button', { name: 'Replay' }).click()
    await expect.poll(() => face.evaluate((el) => getComputedStyle(el).translate)).toBe('0px -7px')
  })

  test('Keep, Refine or Drop and a note are kept in this browser, and the copied notes explain themselves', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write'])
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
    const text = await page.evaluate(() => navigator.clipboard.readText())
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
    await visit(page, '/preview/components#tabs?tab=Roofing')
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
    await visit(page, '/preview/components#live-dots')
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
    await page.evaluate(() => (location.hash = 'fade-up'))
    await page.getByRole('button', { name: 'Replay' }).click()
    await expect(stage(page).locator('.reveal').first()).toHaveCSS('opacity', '1')
  })

  test('every control is reached by the keyboard, with a visible focus ring', async ({ page, isMobile }) => {
    test.skip(isMobile, 'keyboard')
    await visit(page, '/preview/components#tabs')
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
    [667, 375],
    [820, 1180],
    [1366, 800],
  ]) {
    test(`nothing runs off the side, and taps are big enough, at ${width}x${height}`, async ({ page }) => {
      await page.setViewportSize({ width, height })
      for (const id of ['tabs', 'tool-card', 'live-dots', 'flow-diagram', 'section-heading?section=People']) {
        await visit(page, `/preview/components#${id}`)
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), id).toBeLessThanOrEqual(0)
        const small = await page.locator('main [data-kit-stage] ~ div button, main fieldset[data-control] label, [data-kit-take] button, [data-kit-stage] > div:last-child > *').evaluateAll((all) =>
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

test('on a small phone the bar and the stage\'s buttons each stay on one line, and sideways the stage is on the first screen', async ({ page }) => {
  const tops = (selector: string) => page.locator(selector).evaluateAll((all) => [...new Set(all.map((el) => Math.round(el.getBoundingClientRect().top)))])
  for (const [width, height] of [
    [320, 568],
    [667, 375],
  ]) {
    await page.setViewportSize({ width, height })
    await visit(page, '/preview/components#tabs')
    expect(await tops('[data-kit-bar] button, [data-kit-bar] a'), `bar at ${width}`).toHaveLength(1)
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
