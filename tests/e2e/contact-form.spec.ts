import { test, expect, type Page } from '@playwright/test'
import { SEND_TIMEOUT } from '../e2e-env'
import { APP_JS } from './app-js'

/**
 * The panel appears once the page has hydrated and fetched its chunk; the first
 * page a cold test server renders in WebKit under a full parallel run took over 5s.
 */
const HYDRATED = 15_000

/**
 * The contact form, in its panel (opened at /#contact), driven like a visitor
 * would. Runs against the test-mode server: Turnstile uses Cloudflare's
 * always-pass test site key and no email is sent. The panel itself (opening,
 * closing, history, focus) is covered in contact-panel.spec.ts.
 */

test.use({ contextOptions: { reducedMotion: 'reduce' } })


// Give each test its own client IP so the per-IP rate limit (5/hour) never
// carries over between tests. Tests that also intercept /api/contact must use
// route.fallback() so the request still reaches this handler.
test.beforeEach(async ({ page }) => {
  const octet = () => Math.floor(Math.random() * 256)
  const ip = `10.${octet()}.${octet()}.${octet()}`
  await page.route('/api/contact', (route) =>
    route.continue({ headers: { ...route.request().headers(), 'x-real-ip': ip } })
  )
})

const SENT = 'Sent. I will reply by email.'
/** The form's one button: Send message, then Sending, Sent or Try again. */
const submit = (page: Page) => page.locator('#contact-panel button[type="submit"]')

async function fillForm(page: Page) {
  const form = page.locator('#contact-panel form')
  await form.getByLabel('Name').fill('Test Visitor')
  await form.getByLabel('Email').fill('visitor@example.com')
  await form.getByLabel('Topic').fill('An end-to-end test')
  await form.getByLabel('Message').fill('Hello! This is an end-to-end test message.')
}

async function waitForTurnstileToken(page: Page) {
  // Turnstile runs on the first focus or input in the form (hooks/useTurnstileOnIntent.tsx),
  // so call this after filling a field. The token comes from Cloudflare's real script,
  // so it gets the same budget as a send (5s was flaky in WebKit under load).
  await expect(page.locator('#contact-panel input[name="cf-turnstile-response"]')).toHaveValue(/.+/, { timeout: SEND_TIMEOUT })
}

async function openContactForm(page: Page) {
  // Not 'load': a test holding Turnstile's script back would hang whenever the
  // page's other resources are slow. Tests wait on hydration-dependent state
  // instead (the token, or the Send button being enabled).
  // The address opens the panel on arrival.
  await page.goto('/#contact', { waitUntil: 'domcontentloaded' })
  await expect(page.getByRole('dialog', { name: /Want to work together/ })).toBeVisible({ timeout: HYDRATED })
  await expect(page.getByRole('button', { name: 'Send message' })).toBeEnabled()
}

test('a visitor can send a message', { tag: ['@cross-browser', '@smoke'] }, async ({ page }) => {
  await openContactForm(page)
  await fillForm(page)
  await waitForTurnstileToken(page)
  await page.getByRole('button', { name: 'Send message' }).click()

  await expect(page.getByText(SENT)).toBeVisible({ timeout: SEND_TIMEOUT })
  await expect(submit(page)).toHaveAttribute('data-state', 'done')
})

/** Every change of words in a live region of the panel, in order. */
async function listen(page: Page) {
  await page.evaluate(() => {
    const heard: string[] = []
    Object.assign(window, { heard })
    const said = new Map<Element, string>()
    const read = () => {
      for (const el of document.querySelectorAll('#contact-panel :is([role="status"], [role="alert"], [aria-live])')) {
        const words = el.textContent ?? ''
        if (words && words !== said.get(el)) heard.push(words)
        said.set(el, words)
      }
    }
    read()
    new MutationObserver(read).observe(document.getElementById('contact-panel')!, { subtree: true, childList: true, characterData: true })
  })
}
const heard = (page: Page) => page.evaluate(() => (window as unknown as { heard: string[] }).heard)

test('one button sends, waits and says Sent; each event is read out once, and the focus is kept', async ({ page }) => {
  await openContactForm(page)
  await fillForm(page)
  await waitForTurnstileToken(page)
  await listen(page)
  // Enter in a field: the field goes away while sending, so the focus moves to the button.
  await page.locator('#contact-panel').getByLabel('Topic').press('Enter')
  await expect(submit(page)).toHaveAttribute('data-state', 'done', { timeout: SEND_TIMEOUT })
  await expect(submit(page)).toBeFocused()
  expect(await heard(page)).toEqual(['Sending your message', SENT])

  // Reopened while it says Sent: the fields are covered, so the heading takes the focus.
  await page.keyboard.press('Escape')
  await expect(page.locator('#contact-panel')).toBeHidden()
  await page.locator('[data-site-footer]').getByRole('link', { name: 'Send me a message' }).click()
  await expect(page.locator('#contact-panel').getByRole('heading', { name: /Want to work together/ })).toBeFocused()

  await page.getByRole('button', { name: 'Send another message' }).click()
  await expect(page.locator('#contact-panel').getByLabel('Name')).toBeFocused()
  await expect(page.locator('#contact-panel').getByLabel('Message')).toHaveValue('')
  await expect(submit(page)).toHaveAttribute('data-state', 'ready')
})

test('after a failed send the message can be changed, and a mistake in it shows its field', async ({ page }) => {
  let fail = true
  await page.route('/api/contact', (route) => (fail ? route.fulfill({ status: 500, json: { error: 'The server did not answer.' } }) : route.fallback()))
  await openContactForm(page)
  await fillForm(page)
  await waitForTurnstileToken(page)
  const before = await submit(page).boundingBox()
  await submit(page).click()
  const panel = page.locator('#contact-panel')
  await expect(panel.getByRole('alert').filter({ hasText: 'Not sent' })).toContainText('The server did not answer.')
  await expect(submit(page)).toHaveAccessibleName('Try again')
  expect(await submit(page).boundingBox(), 'the button never moves').toEqual(before)

  await panel.getByRole('button', { name: 'Edit message' }).click()
  const message = panel.getByLabel('Message')
  await expect(message).toBeFocused()
  await expect(message).toHaveValue('Hello! This is an end-to-end test message.')
  // Emptied and sent again: the fields stay in view, with the error on the one to fix.
  await message.fill('')
  await submit(page).click()
  await expect(message).toBeVisible()
  await expect(message).toHaveAttribute('aria-invalid', 'true')
  await expect(message).toBeFocused()

  fail = false
  await message.fill('A better message than the first one.')
  await submit(page).click()
  await expect(page.getByText(SENT)).toBeVisible({ timeout: SEND_TIMEOUT })
})

test('the fields never flash back between the browser check and the send', async ({ page }) => {
  let release = () => {}
  const released = new Promise<void>((resolve) => (release = resolve))
  await page.route('https://challenges.cloudflare.com/turnstile/**', async (route) => {
    await released
    await route.continue()
  })
  await openContactForm(page)
  await fillForm(page)
  await submit(page).click()
  await expect(submit(page)).toHaveAttribute('data-state', 'busy')
  await page.evaluate(() => {
    const fields = document.querySelector('[data-contact-fields]')!
    Object.assign(window, { flashed: 0 })
    new MutationObserver(() => {
      if (!fields.hasAttribute('inert')) (window as unknown as { flashed: number }).flashed++
    }).observe(fields, { attributes: true })
  })
  release()
  await expect(page.getByText(SENT)).toBeVisible({ timeout: SEND_TIMEOUT })
  expect(await page.evaluate(() => (window as unknown as { flashed: number }).flashed)).toBe(0)
})

test('shows the server message on failure, and a retry succeeds with a fresh Turnstile token', async ({ page }) => {
  // Two full Turnstile round trips against Cloudflare's servers: on a busy CI
  // runner (mobile WebKit in the nightly) that alone can take most of 30s.
  test.setTimeout(60_000)
  const limitMessage = "Your message didn't go through due to our submission limit."
  const tokens: string[] = []
  let calls = 0

  // Cloudflare's test key issues the same dummy token every time, so comparing
  // tokens proves nothing. Instead, hold the remounted widget back after the
  // first send: a retry that reused the spent token would send right away
  // rather than wait for the fresh one.
  let holdTurnstile = false
  let releaseTurnstile = () => {}
  const turnstileReleased = new Promise<void>((resolve) => (releaseTurnstile = resolve))
  await page.route('https://challenges.cloudflare.com/**', async (route) => {
    if (holdTurnstile) await turnstileReleased
    await route.continue()
  })

  await page.route('/api/contact', async (route) => {
    calls++
    tokens.push(route.request().postDataJSON().turnstile)
    if (calls === 1) {
      holdTurnstile = true
      await route.fulfill({ status: 429, json: { error: limitMessage, type: 'rate_limit' } })
    } else {
      await route.fallback()
    }
  })

  await openContactForm(page)
  await fillForm(page)
  await waitForTurnstileToken(page)
  await page.getByRole('button', { name: 'Send message' }).click()
  await expect(page.locator('#contact-panel form').getByText(limitMessage)).toBeVisible()

  // Retry straight away: the spent token was discarded, so the form waits for
  // the fresh one (asked for as the error showed) before sending.
  await page.getByRole('button', { name: 'Try again' }).click()
  await expect(submit(page)).toHaveAttribute('data-state', 'busy')
  expect(calls).toBe(1)

  releaseTurnstile()
  await expect(page.getByText(SENT)).toBeVisible({ timeout: SEND_TIMEOUT })
  expect(calls).toBe(2)
  expect(tokens.every(Boolean)).toBe(true)
})

test('Turnstile runs only once the visitor starts on the form, not on page view or scroll', { tag: '@smoke' }, async ({ page, browserName, isMobile }) => {
  // Cloudflare warns when tokens are issued and never verified (2026-11-10): a
  // visitor who only reads the page must not run a challenge or load its script.
  const challenge: string[] = []
  page.on('request', (r) => {
    if (r.url().startsWith('https://challenges.cloudflare.com/')) challenge.push(r.url())
  })
  await page.goto('/')
  const open = page.locator('#get-in-touch').getByRole('link', { name: 'Send me a message' })
  // A wheel turn; Playwright's mobile WebKit has no wheel (and no touch scrolling), so a phone scrolls the page itself.
  if (browserName === 'webkit' && isMobile) await page.evaluate(() => window.scrollBy(0, 400))
  else await page.mouse.wheel(0, 400)
  // Focusing the link fetches the panel, but runs no challenge.
  await open.focus()
  await page.waitForTimeout(1500)
  expect(challenge).toEqual([])
  await expect(page.locator('input[name="cf-turnstile-response"]')).toHaveCount(0)

  await open.click()
  await page.locator('#contact-panel form').getByLabel('Name').focus()
  await waitForTurnstileToken(page)
  expect(challenge.some((url) => url.includes('/turnstile/v0/api.js'))).toBe(true)
})

test('clicking Send before Turnstile is ready waits for the token, then sends', async ({ page }) => {
  // Hold Turnstile's script back so the visitor beats it to the button.
  let releaseTurnstile = () => {}
  const turnstileReleased = new Promise<void>((resolve) => (releaseTurnstile = resolve))
  await page.route('https://challenges.cloudflare.com/turnstile/**', async (route) => {
    await turnstileReleased
    await route.continue()
  })

  await openContactForm(page)
  await fillForm(page)
  await page.getByRole('button', { name: 'Send message' }).click()
  await expect(submit(page)).toHaveAttribute('data-state', 'busy')

  releaseTurnstile()
  await expect(page.getByText(SENT)).toBeVisible({ timeout: SEND_TIMEOUT })
})

test('on a slow connection, a contact link clicked before the page can handle it still opens the form', async ({ page }) => {
  // Hold all JS back so the server-rendered page is on screen before it can
  // hydrate. Released in one go (not a per-request delay, which adds up across
  // the chunk waterfall).
  let releaseJs = () => {}
  const jsReleased = new Promise<void>((resolve) => (releaseJs = resolve))
  await page.route(APP_JS, async (route) => {
    await jsReleased
    await route.continue()
  })

  await page.goto('/', { waitUntil: 'domcontentloaded' })
  // A plain link: before hydration it only sets the address to #contact.
  await page.locator('#get-in-touch').getByRole('link', { name: 'Send me a message' }).click()
  await expect(page).toHaveURL(/#contact$/)
  await expect(page.locator('#contact-panel')).toHaveCount(0)

  releaseJs()
  await expect(page.getByRole('dialog', { name: /Want to work together/ })).toBeVisible({ timeout: HYDRATED })
  await expect(page.getByRole('button', { name: 'Send message' })).toBeEnabled()
})

test('if Turnstile never loads, the visitor gets an explanation instead of a dead button', async ({ page }) => {
  test.setTimeout(60_000)
  await page.route('https://challenges.cloudflare.com/**', (route) => route.abort())

  await openContactForm(page)
  await fillForm(page)
  await page.getByRole('button', { name: 'Send message' }).click()
  await expect(submit(page)).toHaveAttribute('data-state', 'busy')

  await expect(page.locator('#contact-panel form').getByText("We couldn't verify your browser")).toBeVisible({ timeout: 20_000 })
})

test('network failures show the generic message', async ({ page }) => {
  await page.route('/api/contact', (route) => route.abort())

  await openContactForm(page)
  await fillForm(page)
  await waitForTurnstileToken(page)
  await page.getByRole('button', { name: 'Send message' }).click()

  await expect(page.locator('#contact-panel form').getByText('Oops! Something went wrong. Please try again or email me directly.')).toBeVisible()
})

test('Send shows a focus indicator when reached by keyboard', { tag: '@cross-browser' }, async ({ page }) => {
  await openContactForm(page)
  const send = page.getByRole('button', { name: 'Send message' })
  await expect(send).toBeEnabled() // hydrated, so focus won't be reset under us
  await page.locator('#contact-panel form').getByLabel('Message').focus()
  await page.keyboard.press('Tab')
  await expect(send).toBeFocused()
  await expect(send).toHaveCSS('outline-style', 'solid')
})

test('the form is name, email, a typed required topic and message, with nothing to click (2026-12-12)', { tag: '@cross-browser' }, async ({ page }) => {
  await openContactForm(page)
  await expect(page.getByRole('button', { name: 'Send message' })).toBeEnabled() // hydrated
  const form = page.locator('#contact-panel form')
  await expect(form.getByRole('group', { name: 'Topic' })).toHaveCount(0)
  await expect(form.getByRole('radio')).toHaveCount(0)
  await expect(form.getByLabel('Name')).toBeVisible()
  await expect(form.getByLabel('Email')).toBeVisible()
  await expect(form.getByLabel('Message')).toBeVisible()
  // Topic is a plain text field, required (2026-12-13) and capped at 120 characters.
  const topic = form.getByLabel('Topic')
  await expect(topic).toBeVisible()
  await expect(form.locator('label[for="topic"]')).toHaveText('Topic')
  await expect(topic).toHaveAttribute('aria-required', 'true')
  await expect(topic).toHaveAttribute('maxlength', '120')
  await expect(topic).toHaveAttribute('placeholder', /project/)
  // Tab goes Email, Topic, Message.
  await form.getByLabel('Email').focus()
  await page.keyboard.press('Tab')
  await expect(topic).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(form.getByLabel('Message')).toBeFocused()
})

// Owner, 2026-12-13: "The topic should not be optional in sending a message."
test('a message without a topic is blocked, with the error tied to the field', { tag: '@cross-browser' }, async ({ page }) => {
  let calls = 0
  await page.route('/api/contact', (route) => {
    calls++
    return route.fallback()
  })
  await openContactForm(page)
  await fillForm(page)
  const form = page.locator('#contact-panel form')
  const topic = form.getByLabel('Topic')
  await topic.fill('   ')
  await waitForTurnstileToken(page)
  await page.getByRole('button', { name: 'Send message' }).click()
  await expect(topic).toHaveAttribute('aria-invalid', 'true')
  await expect(topic).toHaveAccessibleDescription(/Please add a topic/)
  await expect(topic).toBeFocused()
  expect(calls).toBe(0)
  // Filling it in clears the error and the message goes.
  await topic.fill('A new website')
  await page.getByRole('button', { name: 'Send message' }).click()
  await expect(page.getByText(SENT)).toBeVisible({ timeout: SEND_TIMEOUT })
})

test('a typed topic is sent with the message', async ({ page }) => {
  await openContactForm(page)
  await fillForm(page)
  await page.locator('#contact-panel form').getByLabel('Topic').fill('A new website')
  await waitForTurnstileToken(page)
  let sent: Record<string, unknown> = {}
  await page.route('/api/contact', (route) => {
    sent = route.request().postDataJSON()
    return route.fallback()
  })
  await page.getByRole('button', { name: 'Send message' }).click()
  await expect(page.getByText(SENT)).toBeVisible({ timeout: SEND_TIMEOUT })
  expect(sent.topic).toBe('A new website')
})

test('an older cached page that still sends a subject is not rejected', async ({ page }) => {
  await openContactForm(page)
  await fillForm(page)
  await waitForTurnstileToken(page)
  await page.route('/api/contact', (route) => {
    const body = { ...route.request().postDataJSON(), subject: 'consulting' }
    return route.fallback({ postData: JSON.stringify(body) })
  })
  await page.getByRole('button', { name: 'Send message' }).click()
  await expect(page.getByText(SENT)).toBeVisible({ timeout: SEND_TIMEOUT })
})

test('client-side validation blocks an empty submission', { tag: ['@cross-browser', '@smoke'] }, async ({ page }) => {
  let calls = 0
  await page.route('/api/contact', (route) => {
    calls++
    return route.fallback()
  })

  await openContactForm(page)
  // Clicking before hydration would hit a button with no handler yet (flaky under load).
  await expect(page.getByRole('button', { name: 'Send message' })).toBeEnabled()
  await page.getByRole('button', { name: 'Send message' }).click()
  await expect(page.getByText('Name must be at least 2 characters')).toBeVisible()
  expect(calls).toBe(0)
})

test('a bad email says so on leaving the field, not only on Send', { tag: '@cross-browser' }, async ({ page }) => {
  await openContactForm(page)
  const form = page.locator('#contact-panel form')
  const email = form.getByLabel('Email')
  // Passing through an empty field says nothing.
  await email.focus()
  await form.getByLabel('Topic').focus()
  await expect(email).not.toHaveAttribute('aria-invalid', 'true')
  await email.fill('visitor@example')
  await expect(email).not.toHaveAttribute('aria-invalid', 'true')
  await form.getByLabel('Topic').focus()
  await expect(email).toHaveAttribute('aria-invalid', 'true')
  await expect(email).toHaveAccessibleDescription(/email/i)
  // Only the email: the fields not reached yet stay quiet.
  await expect(form.getByLabel('Message')).not.toHaveAttribute('aria-invalid', 'true')
  await email.fill('visitor@example.com')
  await expect(email).not.toHaveAttribute('aria-invalid', 'true')
})

test('pressing Enter in a field submits the form, like Go on a phone keyboard', { tag: '@cross-browser' }, async ({ page }) => {
  await openContactForm(page)
  await fillForm(page)
  await waitForTurnstileToken(page)
  await page.locator('#contact-panel form').getByLabel('Email').press('Enter')

  await expect(page.getByText(SENT)).toBeVisible({ timeout: SEND_TIMEOUT })
})

test('validation errors are tied to their fields for screen readers', async ({ page }) => {
  await openContactForm(page)
  await expect(page.getByRole('button', { name: 'Send message' })).toBeEnabled() // hydrated
  await page.getByRole('button', { name: 'Send message' }).click()

  const form = page.locator('#contact-panel form')
  const name = form.getByLabel('Name')
  await expect(name).toHaveAttribute('aria-invalid', 'true')
  await expect(name).toHaveAccessibleDescription('Name must be at least 2 characters')
  // The first invalid field is focused, and its label clears the panel's pinned header.
  await expect(name).toBeFocused()
  await expect
    .poll(async () => {
      const headerBottom = await page.locator('#contact-panel [data-panel-header]').evaluate((el) => el.getBoundingClientRect().bottom)
      const labelTop = await form.locator('label[for="name"]').evaluate((el) => el.getBoundingClientRect().top)
      return labelTop - headerBottom
    })
    .toBeGreaterThanOrEqual(0)

  // Fixing a field clears its error as you type (it stayed until the next Send, 2026-12-16).
  await name.fill('Maya Lin')
  await expect(name).not.toHaveAttribute('aria-invalid', 'true')
  await expect(form.getByText('Name must be at least 2 characters')).toHaveCount(0)
  // The other fields keep theirs until fixed.
  await expect(form.getByLabel('Email')).toHaveAttribute('aria-invalid', 'true')
})

test("Vercel's firewall 429 gets a readable message, not the raw error object", async ({ page }) => {
  // The WAF rate limit answers before the app does, with its own JSON shape.
  await page.route('/api/contact', (route) =>
    route.fulfill({
      status: 429,
      json: { error: { code: '429', message: 'Too Many Requests', id: 'sfo1::test' } },
    })
  )

  await openContactForm(page)
  await fillForm(page)
  await waitForTurnstileToken(page)
  await page.getByRole('button', { name: 'Send message' }).click()

  const form = page.locator('#contact-panel form')
  await expect(form.getByText(/too many messages/i)).toBeVisible()
  await expect(form.getByText('[object Object]')).toHaveCount(0)
})

test.describe('on a phone', () => {
  test.use({ viewport: { width: 375, height: 760 }, hasTouch: true })

  test('the form is a sheet from the bottom, the full width, with Send in reach', { tag: '@cross-browser' }, async ({ page }) => {
    await openContactForm(page)
    const panel = page.locator('#contact-panel')
    // Settled: the sheet's rise has ended at the window's foot.
    await expect.poll(() => panel.evaluate((el) => Math.round(el.getBoundingClientRect().bottom))).toBe(760)
    const box = (await panel.boundingBox())!
    expect(box.x).toBe(0)
    expect(box.width).toBe(375)
    expect(box.y).toBeGreaterThan(0)
    // Nothing spills sideways, and Send scrolls into view inside the sheet.
    expect(await panel.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
    const send = page.getByRole('button', { name: 'Send message' })
    await send.scrollIntoViewIfNeeded()
    await expect(send).toBeInViewport({ ratio: 1 })
    const sendBox = (await send.boundingBox())!
    expect(sendBox.height).toBeGreaterThanOrEqual(44)
    const close = panel.getByRole('button', { name: 'Close' })
    const closeBox = (await close.boundingBox())!
    expect(closeBox.width).toBeGreaterThanOrEqual(44)
    expect(closeBox.height).toBeGreaterThanOrEqual(44)
  })

  test('the scroll-to-top button never covers the way in to the form or the contact email', { tag: '@cross-browser' }, async ({ page }) => {
    await page.goto('/')
    await expect(page.locator('button[aria-label="Scroll to top of page"]')).toHaveCount(0) // at the top, hidden
    // No step waits for a painted frame. An earlier version awaited two
    // requestAnimationFrame calls per step (400 frames), and one CI run (2026-12-02)
    // stopped getting frames from the headless browser for 86s and hit the 90s test
    // timeout (trace: no frame after the first 4s of the loop). What is checked
    // does not need paint: the button's state comes from the scroll event and the
    // layout, so each step jumps (behavior 'instant', since the page's CSS smooth
    // scrolling would otherwise animate it), fires the scroll event itself, and lets
    // React flush its update on a timer before reading the geometry.
    const covered = await page.evaluate(async () => {
      const settle = () => new Promise((resolve) => setTimeout(resolve, 0))
      const email = document.querySelector<HTMLElement>('#get-in-touch a[href="mailto:contact@n8builds.dev"]')!
      const send = document.querySelector<HTMLElement>('#get-in-touch a[href="#contact"]')!
      const max = document.documentElement.scrollHeight - innerHeight
      const hits: string[] = []
      let shown = 0
      let aside = 0
      // Through the page's end, 10px at a time, to the very bottom.
      for (let y = max - 1500; y <= max; y += 10) {
        window.scrollTo({ top: y, behavior: 'instant' })
        window.dispatchEvent(new Event('scroll'))
        await settle()
        const button = document.querySelector<HTMLElement>('button[aria-label="Scroll to top of page"]')
        // Skip only while it is hidden or has stepped aside. Its opacity is not read: without
        // painted frames its fade has not advanced, and a shown button must be checked.
        if (!button) continue
        if (button.dataset.state === 'aside') {
          aside++
          continue
        }
        shown++
        const b = button.getBoundingClientRect()
        for (const [name, el] of [['email', email], ['Send me a message', send]] as const) {
          const r = el.getBoundingClientRect()
          if (r.right > b.left && r.left < b.right && r.bottom > b.top && r.top < b.bottom) hits.push(`${name} at scrollY ${y}`)
        }
      }
      return { hits, shown, aside }
    })
    expect(covered.hits).toEqual([])
    // The walk really exercised both states: shown above the band, aside over it.
    expect(covered.shown).toBeGreaterThan(0)
    expect(covered.aside).toBeGreaterThan(0)
  })
})

// The site is dark-only, but an earlier version saved a theme choice in the
// browser. A visitor with a saved "light" (or "system" on a light OS) got
// white fields and dim labels until the theme was forced to dark.
for (const [saved, colorScheme] of [['light', 'dark'], ['system', 'light']] as const) {
  test(`fields stay dark with a saved "${saved}" theme`, { tag: '@cross-browser' }, async ({ browser }) => {
    const context = await browser.newContext({ colorScheme, reducedMotion: 'reduce' })
    await context.addInitScript((value) => localStorage.setItem('theme', value), saved)
    const page = await context.newPage()
    await openContactForm(page)
    await expect(page.locator('html')).toHaveClass(/\bdark\b/)
    await expect(page.locator('#contact-panel form').getByLabel('Name')).toHaveCSS('background-color', /^(?!rgb\(255, 255, 255\))/)
    await context.close()
  })
}
