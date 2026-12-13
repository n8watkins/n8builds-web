import { test, expect, type Page } from '@playwright/test'
import { SEND_TIMEOUT } from '../e2e-env'
import { APP_JS } from './app-js'

/**
 * The homepage contact form, driven like a visitor would. Runs against the
 * test-mode server: Turnstile uses Cloudflare's always-pass test site key and
 * no email is sent.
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

async function fillForm(page: Page) {
  const form = page.locator('#contact form')
  await form.getByLabel('Name').fill('Test Visitor')
  await form.getByLabel('Email').fill('visitor@example.com')
  await form.getByLabel('Topic').fill('An end-to-end test')
  await form.getByLabel('Message').fill('Hello! This is an end-to-end test message.')
}

async function waitForTurnstileToken(page: Page) {
  // Turnstile runs on the first focus or input in the form (hooks/useTurnstileOnIntent.tsx),
  // so call this after filling a field. The token comes from Cloudflare's real script,
  // so it gets the same budget as a send (5s was flaky in WebKit under load).
  await expect(page.locator('#contact input[name="cf-turnstile-response"]')).toHaveValue(/.+/, { timeout: SEND_TIMEOUT })
}

async function openContactForm(page: Page) {
  // Not 'load': a test holding Turnstile's script back would hang whenever the
  // page's other resources are slow. Tests wait on hydration-dependent state
  // instead (the token, or the Send button being enabled).
  await page.goto('/#contact', { waitUntil: 'domcontentloaded' })
  await page.locator('#contact form').scrollIntoViewIfNeeded()
  // Hydrated: a field filled before then would never start Turnstile (it runs on
  // the first focus or input React sees).
  await expect(page.getByRole('button', { name: /Send Message/ })).toBeEnabled()
}

test('a visitor can send a message', { tag: ['@cross-browser', '@smoke'] }, async ({ page }) => {
  await openContactForm(page)
  await fillForm(page)
  await waitForTurnstileToken(page)
  await page.getByRole('button', { name: /Send Message/ }).click()

  await expect(page.getByText('Message sent successfully!')).toBeVisible({ timeout: SEND_TIMEOUT })
  // The form that had focus is gone; focus lands on the result instead of <body>.
  await expect(page.getByRole('heading', { name: 'Message sent successfully!' })).toBeFocused()
  // This file runs with reduced motion: no confetti (lottie ignores the CSS rule).
  await expect(page.locator('[data-confetti]')).toHaveCount(0)
})

test.describe('motion allowed', () => {
  test.use({ contextOptions: { reducedMotion: 'no-preference' } })

  test('a successful send celebrates with confetti', async ({ page }) => {
    await openContactForm(page)
    await fillForm(page)
    await waitForTurnstileToken(page)
    await page.getByRole('button', { name: /Send Message/ }).click()

    await expect(page.getByText('Message sent successfully!')).toBeVisible({ timeout: SEND_TIMEOUT })
    await expect(page.locator('[data-confetti] svg')).toBeVisible()
  })

  // Needs motion allowed: with reduced motion the confetti is never loaded.
  test('a sent message still shows success if the confetti chunk fails to load', async ({ page }) => {
    await openContactForm(page)
    await fillForm(page)
    await waitForTurnstileToken(page)
    // As after a deploy since the page was opened: chunks not loaded yet are gone.
    await page.route('**/_next/static/chunks/**', (route) => route.fulfill({ status: 404, body: '' }))
    const chunkFailed = page.waitForResponse((r) => r.url().includes('/_next/static/chunks/') && r.status() === 404)
    await page.getByRole('button', { name: /Send Message/ }).click()

    // The success screen renders before the confetti chunk fails, so check it
    // again once the failure has had time to propagate.
    await expect(page.getByText('Message sent successfully!')).toBeVisible({ timeout: SEND_TIMEOUT })
    await chunkFailed
    await page.waitForTimeout(1000)
    await expect(page.getByText('Message sent successfully!')).toBeVisible()
    await expect(page.getByText('Something went wrong')).toHaveCount(0)
  })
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
  await page.getByRole('button', { name: /Send Message/ }).click()
  await expect(page.locator('#contact form').getByText(limitMessage)).toBeVisible()

  // Retry straight away: the spent token was discarded, so the form waits for
  // the fresh one (asked for as the error showed) before sending.
  await page.getByRole('button', { name: /Send Message/ }).click()
  await expect(page.getByRole('button', { name: /Verifying/ })).toBeVisible()
  expect(calls).toBe(1)

  releaseTurnstile()
  await expect(page.getByText('Message sent successfully!')).toBeVisible({ timeout: SEND_TIMEOUT })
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
  await openContactForm(page)
  await expect(page.getByRole('button', { name: /Send Message/ })).toBeEnabled() // hydrated
  // A wheel turn; Playwright's mobile WebKit has no wheel (and no touch scrolling), so a phone scrolls the page itself.
  if (browserName === 'webkit' && isMobile) await page.evaluate(() => window.scrollBy(0, 400))
  else await page.mouse.wheel(0, 400)
  await page.waitForTimeout(1500)
  expect(challenge).toEqual([])
  await expect(page.locator('input[name="cf-turnstile-response"]')).toHaveCount(0)

  await page.locator('#contact form').getByLabel('Name').focus()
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
  await page.getByRole('button', { name: /Send Message/ }).click()
  await expect(page.getByRole('button', { name: /Verifying/ })).toBeVisible()

  releaseTurnstile()
  await expect(page.getByText('Message sent successfully!')).toBeVisible({ timeout: SEND_TIMEOUT })
})

test('on a slow connection, Send is not clickable until the form can handle it', async ({ page }) => {
  // Hold all JS back so the server-rendered form is on screen before it can
  // hydrate. Released in one go (not a per-request delay, which adds up across
  // the chunk waterfall).
  let releaseJs = () => {}
  const jsReleased = new Promise<void>((resolve) => (releaseJs = resolve))
  await page.route(APP_JS, async (route) => {
    await jsReleased
    await route.continue()
  })
  await page.route('https://challenges.cloudflare.com/turnstile/**', () => {}) // never answers

  await page.goto('/#contact', { waitUntil: 'domcontentloaded' })
  await expect(page.getByRole('button', { name: /Send Message/ })).toBeDisabled()
  await fillForm(page)

  // Playwright's click waits for the button to become enabled, as a visitor would.
  releaseJs()
  await page.getByRole('button', { name: /Send Message/ }).click()
  await expect(page.getByRole('button', { name: /Verifying/ })).toBeVisible()
})

test('if Turnstile never loads, the visitor gets an explanation instead of a dead button', async ({ page }) => {
  test.setTimeout(60_000)
  await page.route('https://challenges.cloudflare.com/**', (route) => route.abort())

  await openContactForm(page)
  await fillForm(page)
  await page.getByRole('button', { name: /Send Message/ }).click()
  await expect(page.getByRole('button', { name: /Verifying/ })).toBeVisible()

  await expect(page.locator('#contact form').getByText("We couldn't verify your browser")).toBeVisible({ timeout: 20_000 })
})

test('network failures show the generic message', async ({ page }) => {
  await page.route('/api/contact', (route) => route.abort())

  await openContactForm(page)
  await fillForm(page)
  await waitForTurnstileToken(page)
  await page.getByRole('button', { name: /Send Message/ }).click()

  await expect(page.locator('#contact form').getByText('Oops! Something went wrong. Please try again or email me directly.')).toBeVisible()
})

test('Send shows a focus indicator when reached by keyboard', { tag: '@cross-browser' }, async ({ page }) => {
  await openContactForm(page)
  const send = page.getByRole('button', { name: /Send Message/ })
  await expect(send).toBeEnabled() // hydrated, so focus won't be reset under us
  await page.locator('#contact form').getByLabel('Message').focus()
  await page.keyboard.press('Tab')
  await expect(send).toBeFocused()
  expect(await send.evaluate((el) => getComputedStyle(el).boxShadow)).not.toBe('none')
})

test('the form is name, email, a typed required topic and message, with nothing to click (2026-12-12)', { tag: '@cross-browser' }, async ({ page }) => {
  await openContactForm(page)
  await expect(page.getByRole('button', { name: /Send Message/ })).toBeEnabled() // hydrated
  const form = page.locator('#contact form')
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
  const form = page.locator('#contact form')
  const topic = form.getByLabel('Topic')
  await topic.fill('   ')
  await waitForTurnstileToken(page)
  await page.getByRole('button', { name: /Send Message/ }).click()
  await expect(topic).toHaveAttribute('aria-invalid', 'true')
  await expect(topic).toHaveAccessibleDescription(/Please add a topic/)
  await expect(topic).toBeFocused()
  expect(calls).toBe(0)
  // Filling it in clears the error and the message goes.
  await topic.fill('A new website')
  await page.getByRole('button', { name: /Send Message/ }).click()
  await expect(page.getByText('Message sent successfully!')).toBeVisible({ timeout: SEND_TIMEOUT })
})

test('a typed topic is sent with the message', async ({ page }) => {
  await openContactForm(page)
  await fillForm(page)
  await page.locator('#contact form').getByLabel('Topic').fill('A new website')
  await waitForTurnstileToken(page)
  let sent: Record<string, unknown> = {}
  await page.route('/api/contact', (route) => {
    sent = route.request().postDataJSON()
    return route.fallback()
  })
  await page.getByRole('button', { name: /Send Message/ }).click()
  await expect(page.getByText('Message sent successfully!')).toBeVisible({ timeout: SEND_TIMEOUT })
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
  await page.getByRole('button', { name: /Send Message/ }).click()
  await expect(page.getByText('Message sent successfully!')).toBeVisible({ timeout: SEND_TIMEOUT })
})

test('client-side validation blocks an empty submission', { tag: ['@cross-browser', '@smoke'] }, async ({ page }) => {
  let calls = 0
  await page.route('/api/contact', (route) => {
    calls++
    return route.fallback()
  })

  await openContactForm(page)
  // Clicking before hydration would hit a button with no handler yet (flaky under load).
  await expect(page.getByRole('button', { name: /Send Message/ })).toBeEnabled()
  await page.getByRole('button', { name: /Send Message/ }).click()
  await expect(page.getByText('Name must be at least 2 characters')).toBeVisible()
  expect(calls).toBe(0)
})

test('pressing Enter in a field submits the form, like Go on a phone keyboard', { tag: '@cross-browser' }, async ({ page }) => {
  await openContactForm(page)
  await fillForm(page)
  await waitForTurnstileToken(page)
  await page.locator('#contact form').getByLabel('Email').press('Enter')

  await expect(page.getByText('Message sent successfully!')).toBeVisible({ timeout: SEND_TIMEOUT })
})

test('validation errors are tied to their fields for screen readers', async ({ page }) => {
  await openContactForm(page)
  await expect(page.getByRole('button', { name: /Send Message/ })).toBeEnabled() // hydrated
  await page.getByRole('button', { name: /Send Message/ }).click()

  const form = page.locator('#contact form')
  const name = form.getByLabel('Name')
  await expect(name).toHaveAttribute('aria-invalid', 'true')
  await expect(name).toHaveAccessibleDescription('Name must be at least 2 characters')
  // The first invalid field is focused, and its label clears the fixed navbar.
  await expect(name).toBeFocused()
  const navBottom = await page.locator('nav[aria-label="Primary"]').evaluate((el) => el.getBoundingClientRect().bottom)
  const labelTop = await form.locator('label[for="name"]').evaluate((el) => el.getBoundingClientRect().top)
  expect(labelTop).toBeGreaterThanOrEqual(navBottom)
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
  await page.getByRole('button', { name: /Send Message/ }).click()

  const form = page.locator('#contact form')
  await expect(form.getByText(/too many messages/i)).toBeVisible()
  await expect(form.getByText('[object Object]')).toHaveCount(0)
})

test.describe('on a phone', () => {
  test.use({ viewport: { width: 375, height: 760 }, hasTouch: true })

  test('the scroll-to-top button never covers the form or the contact email', { tag: '@cross-browser' }, async ({ page }) => {
    await page.goto('/')
    await expect(page.getByRole('button', { name: /Send Message/ })).toBeEnabled() // hydrated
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
      const email = document.querySelector<HTMLElement>('#contact form a[href="mailto:contact@n8builds.dev"]')!
      const send = document.querySelector<HTMLElement>('#contact button[type="submit"]')!
      const max = document.documentElement.scrollHeight - innerHeight
      const hits: string[] = []
      let shown = 0
      let aside = 0
      // Through the whole contact band, 10px at a time, to the very bottom.
      for (let y = max - 2000; y <= max; y += 10) {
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
        for (const [name, el] of [['email', email], ['Send', send]] as const) {
          const r = el.getBoundingClientRect()
          if (r.right > b.left && r.left < b.right && r.bottom > b.top && r.top < b.bottom) hits.push(`${name} at scrollY ${y}`)
        }
      }
      return { hits, shown, aside }
    })
    expect(covered.hits).toEqual([])
    // The walk really exercised both states: shown above and below the form, aside over it.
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
    await expect(page.locator('#contact form').getByLabel('Name')).toHaveCSS('background-color', /^(?!rgb\(255, 255, 255\))/)
    await context.close()
  })
}
