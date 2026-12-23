import { test, expect, type Page } from '@playwright/test'

/**
 * /preview/new-buttons (owner, 2026-12-22): the live home page with the kit's Main button, and the
 * contact panel in the same style. Its sends are played, so nothing here may reach /api/contact.
 */

test.use({ contextOptions: { reducedMotion: 'reduce' } })

const PREVIEW = '/preview/new-buttons'
const TYPED = 'Hello! This is a message worth keeping.'
/** The played wait (2.8 s) and then some. */
const PLAYED = 10_000

const panel = (page: Page) => page.getByRole('dialog', { name: /Want to work together/ })
const submit = (page: Page) => panel(page).locator('button[type="submit"]')
const endButton = (page: Page) => page.locator('#get-in-touch').getByRole('link', { name: 'Send me a message' })
const footerLink = (page: Page) => page.locator('[data-site-footer]').getByRole('link', { name: 'Send me a message' })

let sent: string[] = []
test.beforeEach(({ page }) => {
  sent = []
  page.on('request', (r) => {
    if (r.url().includes('/api/contact')) sent.push(r.method())
  })
})
test.afterEach(() => expect(sent, 'nothing goes to the server').toEqual([]))

async function visit(page: Page, url: string) {
  await page.goto(url)
  await expect(page.locator('html[data-contact-ready]')).toBeAttached({ timeout: 15_000 })
}

async function fill(page: Page) {
  await panel(page).getByLabel('Name').fill('Test Visitor')
  await panel(page).getByLabel('Email').fill('visitor@example.com')
  await panel(page).getByLabel('Topic').fill('A project')
  await panel(page).getByLabel('Message').fill(TYPED)
}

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

test('it is the home page with the new buttons, and is not indexed', async ({ page }) => {
  await visit(page, PREVIEW)
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
  await expect(endButton(page)).toHaveAttribute('data-main-button', '')
  await expect(page.locator('#quote').getByRole('button', { name: 'Get my quote' })).toHaveAttribute('data-kind', 'primary')
  await expect(page.locator('#build-log').getByRole('link', { name: 'See the full build log' })).toHaveAttribute('data-kind', 'secondary')
  await expect(page.locator('#loadout').getByRole('link', { name: 'See the full loadout' })).toHaveAttribute('data-kind', 'secondary')
})

test('the closing band, the footer and the navbar open the same new panel', async ({ page, isMobile }) => {
  await visit(page, PREVIEW)
  const ways = [endButton(page), footerLink(page)]
  if (!isMobile) ways.push(page.locator('nav[aria-label="Primary"]').getByRole('link', { name: 'Contact', exact: true }))
  for (const way of ways) {
    await way.click()
    await expect(submit(page)).toHaveAttribute('data-main-button', '')
    await page.keyboard.press('Escape')
    await expect(panel(page)).toBeHidden()
    await expect(way).toBeFocused()
  }
})

test('arriving at #contact opens the new panel too', async ({ page }) => {
  await visit(page, `${PREVIEW}#contact`)
  await expect(submit(page)).toHaveAttribute('data-main-button', '')
})

test('a message is played as sent: one button, focus kept, each event said once', async ({ page }) => {
  await visit(page, PREVIEW)
  await endButton(page).click()
  await fill(page)
  await listen(page)
  // Enter in a field: it goes away while sending, so the focus moves to the button.
  await panel(page).getByLabel('Topic').press('Enter')
  await expect(submit(page)).toHaveAttribute('data-state', 'busy')
  await expect(submit(page)).toBeFocused()
  await expect(panel(page).getByText('Sent. I will reply by email.')).toBeVisible({ timeout: PLAYED })
  await expect(submit(page)).toHaveAttribute('data-state', 'done')
  await expect(submit(page)).toBeFocused()
  expect(await heard(page)).toEqual(['Sending your message', 'Sent. I will reply by email.'])

  await panel(page).getByRole('button', { name: 'Send another message' }).click()
  await expect(panel(page).getByLabel('Name')).toBeFocused()
  await expect(panel(page).getByLabel('Message')).toHaveValue('')
  await expect(submit(page)).toHaveAttribute('data-state', 'ready')
})

test('?send=fail: it says so once, keeps the message, and Try again works', async ({ page }) => {
  await visit(page, `${PREVIEW}?send=fail`)
  await endButton(page).click()
  await fill(page)
  await listen(page)
  await submit(page).click()
  await expect(submit(page)).toHaveAttribute('data-state', 'busy')
  const before = await submit(page).boundingBox()
  await expect(panel(page).getByRole('alert')).toContainText('Not sent', { timeout: PLAYED })
  await expect(submit(page)).toHaveAccessibleName('Try again')
  await expect(submit(page)).toBeFocused()
  expect(await submit(page).boundingBox(), 'the button never moves').toEqual(before)
  expect(await heard(page)).toEqual(['Sending your message', 'Not sentThe server did not answer. Your message is still here.'])

  await panel(page).getByRole('button', { name: 'Edit message' }).click()
  await expect(panel(page).getByLabel('Message')).toBeFocused()
  await expect(panel(page).getByLabel('Message')).toHaveValue(TYPED)

  await submit(page).click()
  await expect(submit(page)).toHaveAttribute('data-state', 'done', { timeout: PLAYED })
})

test('the fields are checked as on the live form', async ({ page }) => {
  await visit(page, PREVIEW)
  await endButton(page).click()
  await submit(page).click()
  await expect(panel(page).getByLabel('Name')).toBeFocused()
  await expect(panel(page).getByLabel('Name')).toHaveAttribute('aria-describedby', 'name-error')
  await expect(panel(page).getByText('Name must be at least 2 characters')).toBeVisible()
  await expect(submit(page)).toHaveAttribute('data-state', 'ready')
})

test('the quote request is played too, and recovers', async ({ page }) => {
  await visit(page, `${PREVIEW}?send=fail`)
  const form = page.locator('form#quote')
  await form.getByLabel('Where should the quote go?').fill('visitor@example.com')
  await form.locator('button').click()
  await expect(form.getByRole('alert')).toContainText('The server did not answer', { timeout: PLAYED })
  await form.getByRole('button', { name: 'Try again' }).click()
  await expect(page.locator('[data-quote-done]')).toContainText('visitor@example.com', { timeout: PLAYED })
})

for (const width of [320, 390, 1366, 2490]) {
  test(`${width}px: nothing spills sideways, and Send is in view when the panel opens`, async ({ page }) => {
    await page.setViewportSize({ width, height: width < 640 ? 844 : 900 })
    await visit(page, PREVIEW)
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0)
    await endButton(page).click()
    await expect(submit(page)).toBeInViewport({ ratio: 1 })
    expect(await panel(page).evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0)
  })
}

test('leaving for a live page brings the live panel back', async ({ page }) => {
  await visit(page, PREVIEW)
  await endButton(page).click()
  await expect(submit(page)).toHaveAttribute('data-main-button', '')
  await page.keyboard.press('Escape')
  // Closing steps back in the history: a click before that has landed would be undone by it.
  await expect(panel(page)).toBeHidden()
  await expect(page).not.toHaveURL(/#contact/)
  await page.locator('#build-log').getByRole('link', { name: 'See the full build log' }).click()
  await expect(page).toHaveURL(/\/builds$/, { timeout: 20_000 })
  await footerLink(page).click()
  await expect(panel(page).getByRole('button', { name: /Send Message/ })).toBeVisible()
})

test('/ keeps its own buttons and panel, and loads none of the new parts', async ({ page, request }) => {
  // Not the main button itself: the 404 page uses it, and Next sends the root 404 along with every page.
  const parts = ['data-light-run', 'data-send-light', 'data-contact-fields']
  const html = await (await request.get('/')).text()
  const files = [...new Set(html.match(/\/_next\/static\/[^"'\\ ]+\.(?:js|css)/g))]
  expect(files.length).toBeGreaterThan(5)
  const code = (await Promise.all(files.map(async (f) => (await request.get(f)).text()))).join('\n')
  for (const part of parts) expect((code + html).includes(part), part).toBe(false)

  // And what the live panel fetches when it opens.
  const scripts: Promise<string>[] = []
  page.on('response', (r) => {
    if (/\/_next\/static\/.*\.js/.test(r.url())) scripts.push(r.text().catch(() => ''))
  })
  await visit(page, '/')
  await endButton(page).click()
  await expect(panel(page).getByRole('button', { name: /Send Message/ })).toBeVisible()
  await expect(page.locator('[data-main-button]')).toHaveCount(0)
  const loaded = (await Promise.all(scripts)).join('\n')
  expect(loaded).toContain('contact-panel-title')
  for (const part of parts) expect(loaded.includes(part), part).toBe(false)
})
