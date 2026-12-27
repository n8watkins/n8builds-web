import { test, expect, type Page } from '@playwright/test'

/**
 * The contact panel (owner, 2026-12-16): the contact form opens over a dimmed
 * page from every link to #contact, on any page, instead of sitting at the
 * homepage's foot. In the middle of the page on wide screens (owner,
 * 2026-12-27; before, from the right), from the bottom on a phone.
 * The form itself (fields, Turnstile, sending) is covered in contact-form.spec.ts.
 */

test.use({ contextOptions: { reducedMotion: 'reduce' } })

const panel = (page: Page) => page.getByRole('dialog', { name: /Want to work together/ })
const name = (page: Page) => panel(page).getByLabel('Name')
const primaryNav = (page: Page) => page.locator('nav[aria-label="Primary"]')
const endButton = (page: Page) =>
  page.locator('#get-in-touch').getByRole('link', { name: 'Send me a message' })

/** Opens a page and waits until the panel's loader listens, so a click opens it in place. */
async function visit(page: Page, url: string) {
  await page.goto(url)
  // Hydration: the first page a cold test server renders in WebKit, under a full run, took over 5s.
  await expect(page.locator('html[data-contact-ready]')).toBeAttached({ timeout: 15_000 })
}

test(
  'the homepage has no inline form, and ends with a way in to it',
  { tag: ['@cross-browser', '@smoke'] },
  async ({ page }) => {
    await visit(page, '/')
    await expect(page.locator('#contact, #contact-form, #contact-panel')).toHaveCount(0)
    const band = page.locator('#get-in-touch')
    await expect(
      band.getByRole('heading', { name: 'Want to work together or follow the build?' })
    ).toBeVisible()
    await expect(endButton(page)).toHaveAttribute('aria-haspopup', 'dialog')
    await expect(band.getByRole('link', { name: 'contact@n8builds.dev' })).toHaveAttribute(
      'href',
      'mailto:contact@n8builds.dev'
    )
  }
)

// Owner, 2026-12-22: the sentence on one line, and a white Send.
for (const width of [320, 390, 768, 1440]) {
  test.describe(`the heading at ${width}px`, () => {
    test.use({ viewport: { width, height: 900 } })
    test('is one line in the panel, inside its room, over a white Send', { tag: '@cross-browser' }, async ({ page }) => {
      await visit(page, '/')
      await endButton(page).click()
      const heading = panel(page).getByRole('heading', { name: 'Want to work together or follow the build?' })
      await expect(heading).toBeVisible()
      const fit = () =>
        heading.evaluate(async (el) => {
          await document.fonts.ready
          const text = document.createRange()
          text.selectNodeContents(el)
          return { lines: Math.round(el.clientHeight / parseFloat(getComputedStyle(el).lineHeight)), spare: el.clientWidth - text.getBoundingClientRect().width }
        })
      await expect.poll(async () => (await fit()).lines).toBe(1)
      await expect.poll(async () => (await fit()).spare).toBeGreaterThanOrEqual(0)
      await expect(panel(page).getByRole('button', { name: 'Send message' })).toHaveAttribute('data-kind', 'white')
      const band = page.locator('#get-in-touch h2')
      if (width >= 1024) expect(await band.evaluate((el) => Math.round(el.clientHeight / parseFloat(getComputedStyle(el).lineHeight)))).toBe(1)
    })
  })
}

// From a small tablet up it sits in the middle, whole: a short window gets the phone's tighter
// spacing, and only a very short one loses the intro with its Tech for Pros line.
for (const [width, height] of [
  [640, 800],
  [768, 1024],
  [1280, 600],
  [1366, 657],
  [1280, 720],
  [1440, 900],
]) {
  test.describe(`at ${width}x${height}`, () => {
    test.use({ viewport: { width, height } })
    test('it is in the middle of the page, with Send in view and nothing to scroll', { tag: '@cross-browser' }, async ({ page, isMobile }) => {
      test.skip(isMobile, 'a phone gets the sheet (below)')
      await visit(page, '/#contact')
      await expect(panel(page)).toBeVisible()
      await expect.poll(() => panel(page).evaluate((el) => el.scrollHeight - el.clientHeight)).toBeLessThanOrEqual(0)
      const box = (await panel(page).boundingBox())!
      // The same room left and right, and above and below, and some of each.
      const room = await page.evaluate(() => document.documentElement.clientWidth)
      expect(Math.abs(box.x - (room - box.x - box.width))).toBeLessThanOrEqual(16) // the scrollbar's gutter
      expect(Math.abs(box.y - (height - box.y - box.height))).toBeLessThanOrEqual(2)
      expect(box.x).toBeGreaterThanOrEqual(16)
      expect(box.y).toBeGreaterThanOrEqual(16)
      await expect(panel(page).getByRole('button', { name: 'Send message' })).toBeInViewport({ ratio: 1 })
      await expect(panel(page).getByText('Need technical help with your business?')).toBeVisible({ visible: height >= 656 })
    })
  })
}

test(
  'a button opens it in the middle of the page, focused on Name, and it closes back to the button',
  { tag: ['@cross-browser', '@smoke'] },
  async ({ page, isMobile }) => {
    test.skip(isMobile, 'a phone gets the sheet, focused on its heading (below)')
    await page.setViewportSize({ width: 1440, height: 900 })
    await visit(page, '/')
    await endButton(page).click()
    await expect(panel(page)).toBeVisible()
    await expect(page).toHaveURL(/\/#contact$/)
    await expect(name(page)).toBeFocused()
    // The page behind is locked.
    await expect(page.locator('html')).toHaveClass(/\bmodal-open\b/)

    await panel(page).getByRole('button', { name: 'Close' }).click()
    await expect(panel(page)).toBeHidden()
    await expect(page).toHaveURL(/\/$/)
    await expect(endButton(page)).toBeFocused()
    await expect(page.locator('html')).not.toHaveClass(/\bmodal-open\b/)
  }
)

test(
  'Escape and a press on the dimmed page close it',
  { tag: '@cross-browser' },
  async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await visit(page, '/')
    await primaryNav(page).getByRole('link', { name: 'Contact', exact: true }).click()
    await expect(panel(page)).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(panel(page)).toBeHidden()
    await expect(page).toHaveURL(/\/$/)
    await expect(primaryNav(page).getByRole('link', { name: 'Contact', exact: true })).toBeFocused()

    await primaryNav(page).getByRole('link', { name: 'Contact', exact: true }).click()
    await expect(panel(page)).toBeVisible()
    // Beside the panel, on the dimmed page.
    await page.mouse.click(200, 400)
    await expect(panel(page)).toBeHidden()

    // A press that starts in a field and ends on the page (selecting text) does not.
    await primaryNav(page).getByRole('link', { name: 'Contact', exact: true }).click()
    await expect(panel(page)).toBeVisible()
    const field = (await name(page).boundingBox())!
    await page.mouse.move(field.x + 20, field.y + field.height / 2)
    await page.mouse.down()
    await page.mouse.move(200, 400)
    await page.mouse.up()
    await expect(panel(page)).toBeVisible()
  }
)

test('focus stays inside it, and the page behind does not scroll', async ({ page, isMobile }) => {
  test.skip(isMobile, 'keyboard Tab and the mouse wheel are desktop input')
  await page.setViewportSize({ width: 1280, height: 800 })
  await visit(page, '/')
  await endButton(page).click()
  await expect(name(page)).toBeFocused()
  const outside: string[] = []
  for (let i = 0; i < 25; i++) {
    await page.keyboard.press('Tab')
    const where = await page.evaluate(() => {
      const el = document.activeElement
      if (!el || el === document.body) return 'none'
      return el.closest('#contact-panel') ? 'inside' : el.outerHTML.slice(0, 80)
    })
    if (where !== 'inside' && where !== 'none') outside.push(where)
  }
  expect(outside).toEqual([])

  const before = await page.evaluate(() => window.scrollY)
  await page.mouse.move(200, 400)
  await page.mouse.wheel(0, -600)
  await page.waitForTimeout(400)
  expect(await page.evaluate(() => window.scrollY)).toBe(before)
})

test(
  'what was typed is still there after closing and opening it again',
  { tag: '@cross-browser' },
  async ({ page }) => {
    await visit(page, '/')
    await endButton(page).click()
    await name(page).fill('Maya Lin')
    await panel(page).getByLabel('Message').fill('Half a thought ...')
    await page.keyboard.press('Escape')
    await expect(panel(page)).toBeHidden()
    await endButton(page).click()
    await expect(name(page)).toHaveValue('Maya Lin')
    await expect(panel(page).getByLabel('Message')).toHaveValue('Half a thought ...')
  }
)

test.describe('links from outside', () => {
  // The CI flake (tech-for-pros.spec.ts, 2026-12-17): hashchange is delivered late, and Next's router
  // hydrating can write the old address back before it is, so `location.hash` is already gone when
  // the listeners run. Done here on purpose: set the hash, undo it in the same task.
  test(
    'a #contact hash the router undid before hashchange arrived still opens it',
    { tag: '@cross-browser' },
    async ({ page }) => {
      await visit(page, '/blog')
      await page.evaluate(() => {
        window.location.hash = '#contact'
        window.history.replaceState(
          window.history.state,
          '',
          window.location.pathname + window.location.search
        )
      })
      await expect(panel(page)).toBeVisible({ timeout: 15_000 })
    }
  )

  test(
    '/#contact opens it on arrival; Back closes it and stays on the page',
    { tag: ['@cross-browser', '@smoke'] },
    async ({ page }) => {
      await visit(page, '/blog')
      await visit(page, '/#contact')
      await expect(panel(page)).toBeVisible()
      await page.goBack()
      await expect(panel(page)).toBeHidden()
      await expect(page).toHaveURL(/\/$/)
      // The same link again, later, opens it again.
      await endButton(page).click()
      await expect(panel(page)).toBeVisible()
      await expect(page).toHaveURL(/\/#contact$/)
      // Closing steps back off its entry: one Back from here leaves the homepage.
      await page.keyboard.press('Escape')
      await expect(page).toHaveURL(/\/$/)
      await page.goBack()
      await expect(page).toHaveURL(/\/blog$/)
    }
  )

  test('a contact link tapped while a slow phone is still loading the page opens it', async ({
    page,
    browserName,
  }) => {
    test.skip(browserName !== 'chromium', 'slowing the CPU needs Chromium')
    // The address turns to #contact before the page hydrates; Next's router then writes
    // back the address it started from, so the tap has to be remembered to count.
    const cdp = await page.context().newCDPSession(page)
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 8 })
    await page.goto('/')
    await page.goto('/#contact')
    await expect(panel(page)).toBeVisible({ timeout: 30_000 })
    await expect(page).toHaveURL(/\/#contact$/)
  })

  test(
    '/?inquiry=techforpros-quote#contact opens it with the free site message started',
    { tag: ['@cross-browser', '@smoke'] },
    async ({ page }) => {
      await visit(page, '/?inquiry=techforpros-quote#contact')
      await expect(panel(page)).toBeVisible()
      await expect(panel(page).getByLabel('Message')).toHaveValue(
        /I'd like to claim my free website from Tech for Pros\./
      )
      // Read once: the address goes back to the plain page.
      await expect(page).toHaveURL(/\/#contact$/)
      await page.keyboard.press('Escape')
      await expect(page).toHaveURL(/\/$/)
    }
  )

  test('a preset never overwrites a message already typed', async ({ page }) => {
    await visit(page, '/#contact')
    await panel(page).getByLabel('Message').fill('My own words')
    await page.keyboard.press('Escape')
    await page.evaluate(() => {
      const a = document.createElement('a')
      a.href = '/?inquiry=techforpros-quote#contact'
      a.textContent = 'Preset'
      a.id = 'preset-link'
      document.getElementById('get-in-touch')!.append(a) // in view, not under the fixed navbar
    })
    await page.locator('#preset-link').click()
    await expect(panel(page)).toBeVisible()
    await expect(panel(page).getByLabel('Message')).toHaveValue('My own words')
  })
})

test.describe('from every way in', () => {
  test(
    'the navbar opens it in place on another page',
    { tag: ['@cross-browser', '@smoke'] },
    async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 800 })
      await visit(page, '/loadout')
      await primaryNav(page).getByRole('link', { name: 'Contact', exact: true }).click()
      await expect(panel(page)).toBeVisible()
      await expect(page).toHaveURL(/\/loadout#contact$/)
      await page.goBack()
      await expect(panel(page)).toBeHidden()
      await expect(page).toHaveURL(/\/loadout$/)
    }
  )

  test("the footer's Send me a message link opens it", { tag: '@cross-browser' }, async ({ page }) => {
    await visit(page, '/blog')
    await page.locator('footer').getByRole('link', { name: 'Send me a message' }).click()
    await expect(panel(page)).toBeVisible()
    await expect(page).toHaveURL(/\/blog#contact$/)
  })

  test("the sidebar's Contact opens it", async ({ page }) => {
    await page.setViewportSize({ width: 1600, height: 900 })
    await visit(page, '/')
    await page
      .locator('nav[aria-label="Page sections"]')
      .getByRole('link', { name: 'Contact' })
      .click()
    await expect(panel(page)).toBeVisible()
  })

  test('a link opened in a new tab is left to the browser', async ({ page, context }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await visit(page, '/blog')
    const opened = context.waitForEvent('page')
    await page
      .locator('footer')
      .getByRole('link', { name: 'Send me a message' })
      .click({ modifiers: ['ControlOrMeta'] })
    const tab = await opened
    await expect(panel(page)).toHaveCount(0)
    await expect(tab).toHaveURL(/\/#contact$/)
    await expect(panel(tab)).toBeVisible()
  })
})

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })

  test(
    'the menu opens it as a sheet from the bottom, with the keyboard left down',
    { tag: '@cross-browser' },
    async ({ page }) => {
      await visit(page, '/')
      // Clicked until it opens: a click before hydration does nothing.
      const menu = page.locator('button[aria-controls="mobile-menu"]')
      await expect(async () => {
        if ((await menu.getAttribute('aria-expanded')) !== 'true') await menu.click()
        await expect(menu).toHaveAttribute('aria-expanded', 'true', { timeout: 500 })
      }).toPass()
      await page.locator('#mobile-menu').getByRole('link', { name: 'Contact', exact: true }).click()
      await expect(panel(page)).toBeVisible()
      await expect
        .poll(() => panel(page).evaluate((el) => Math.round(el.getBoundingClientRect().bottom)))
        .toBe(844)
      const box = (await panel(page).boundingBox())!
      expect(box.x).toBe(0)
      expect(box.width).toBe(390)
      // Focus is on the heading, not a field, so no keyboard pops up over the sheet.
      await expect(
        panel(page).getByRole('heading', { name: /Want to work together/ })
      ).toBeFocused()
    }
  )

  // Owner, 2026-12-17: the whole sheet, heading to Send, fits without scrolling.
  // Each size is set with test.use: page.setViewportSize hangs in Firefox on a mobile (isMobile) page.
  for (const [width, height] of [
    [390, 844],
    [360, 740],
    [375, 667],
  ]) {
    test.describe(`at ${width}x${height}`, () => {
      test.use({ viewport: { width, height } })

      test(
        `the whole sheet fits at ${width}x${height} with Send in view and no scrolling`,
        { tag: '@cross-browser' },
        async ({ page }) => {
          await visit(page, '/#contact')
          await expect(panel(page)).toBeVisible()
          const send = panel(page).getByRole('button', { name: 'Send message' })
          await expect(send).toBeVisible()
          // The sheet's content is no taller than the sheet: nothing to scroll.
          await expect
            .poll(() => panel(page).evaluate((el) => el.scrollHeight - el.clientHeight))
            .toBeLessThanOrEqual(0)
          const box = (await send.boundingBox())!
          expect(box.y).toBeGreaterThanOrEqual(0)
          expect(box.y + box.height).toBeLessThanOrEqual(height)
          // Small touch targets stay 44px tall (the Send button is 48px).
          expect(box.height).toBeGreaterThanOrEqual(44)
          for (const field of ['Name', 'Email', 'Topic']) {
            expect(
              (await panel(page).getByLabel(field).boundingBox())!.height
            ).toBeGreaterThanOrEqual(44)
          }
        }
      )
    })
  }
})

test.describe('motion', () => {
  test.use({ contextOptions: { reducedMotion: 'no-preference' } })

  test('it fades in, and not at all under reduced motion', async ({ page, browser }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await visit(page, '/')
    // Pressed once its block has risen into place: with motion the scroll reveal (components/ui/Reveal.tsx)
    // starts as the click scrolls it into view, moving the button up from under the pointer between press
    // and release, so the click landed on the section and nothing opened (WebKit; on main too).
    await endButton(page).scrollIntoViewIfNeeded()
    const reveal = page
      .locator('#get-in-touch .reveal', { has: page.getByRole('link', { name: 'Send me a message' }) })
      .last()
    await expect(reveal).toHaveAttribute('data-revealed', '')
    await expect.poll(() => reveal.evaluate((el) => el.getAnimations().length)).toBe(0)
    await endButton(page).click()
    await expect(panel(page)).toBeVisible()
    expect(await panel(page).evaluate((el) => getComputedStyle(el).transitionDuration)).not.toMatch(
      /^0s(, 0s)*$/
    )

    const reduced = await browser.newContext({
      reducedMotion: 'reduce',
      viewport: { width: 1280, height: 800 },
    })
    const still = await reduced.newPage()
    await still.goto('/#contact')
    await expect(panel(still)).toBeVisible({ timeout: 15_000 })
    expect(await panel(still).evaluate((el) => getComputedStyle(el).transitionDuration)).toMatch(
      /^0s(, 0s)*$/
    )
    await reduced.close()
  })
})
