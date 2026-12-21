import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { join } from 'node:path'
import { test, expect, type APIRequestContext, type BrowserContext, type Page } from '@playwright/test'
import { E2E_BASE_URL, E2E_CARD_ENV, E2E_CARD_PHONES } from '../e2e-env'
import { mintCardToken, mintSession, SESSION_COOKIE, type CardKind } from '../../lib/card-token'

/**
 * The card behind a token, and the owner's card app (docs/DECISIONS.md, "The
 * card behind a token"), against the test server, which has fake numbers and
 * keys (tests/e2e-env.ts): /card and its contact file open only with a card
 * token (or the printed card's own link), each kind shows only its own number,
 * and /card/show is locked by a passkey (a virtual authenticator here) that
 * only the enrollment code can add.
 */

const { business, personal } = E2E_CARD_PHONES
const env = E2E_CARD_ENV

const tokenFor = async (kind: CardKind, options: { now?: number; ttlSeconds?: number } = {}) => (await mintCardToken(kind, { env, ...options }))!.token

/** Logs a context in to the card app, as a passkey unlock would. */
async function signIn(context: BrowserContext) {
  const session = (await mintSession({ env }))!
  const { hostname, protocol } = new URL(E2E_BASE_URL)
  // Secure, as the site sets it, wherever the test server is https. WebKit never sends a Secure cookie
  // to plain-http localhost (Chromium and Firefox do), so there it would sign nobody in.
  const secure = protocol === 'https:'
  await context.addCookies([{ name: SESSION_COOKIE, value: session.value, domain: hostname, path: '/', httpOnly: true, secure, sameSite: 'Strict' }])
}

/** A passkey store on the test browser that says yes to every prompt (Chromium's WebAuthn domain). */
async function virtualAuthenticator(page: Page) {
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('WebAuthn.enable')
  await cdp.send('WebAuthn.addVirtualAuthenticator', {
    options: { protocol: 'ctap2', transport: 'internal', hasResidentKey: true, hasUserVerification: true, isUserVerified: true, automaticPresenceSimulation: true },
  })
}

const codeFrame = (page: Page) => page.locator('[data-card-link]')

test.describe('/card without a token', () => {
  for (const query of ['', '?k=nope', '?src=phone', '?src=link', '?src=card&x=1']) {
    test(`goes home: /card${query}`, async ({ request }) => {
      const response = await request.get(`/card${query}`, { maxRedirects: 0 })
      expect(response.status()).toBe(307)
      expect(response.headers()['location']).toMatch(/^(https?:\/\/[^/]+)?\/$/)
      const body = await response.text()
      expect(body).not.toContain(business)
      expect(body).not.toContain(personal)
    })
  }

  test('goes home with an expired token, and so does the contact file', async ({ request }) => {
    const expired = await tokenFor('business', { now: Date.now() - 8 * 86_400_000 })
    for (const path of [`/card?k=${expired}`, `/card/nathan-watkins.vcf?k=${expired}`, '/card/nathan-watkins.vcf']) {
      const response = await request.get(path, { maxRedirects: 0 })
      expect(response.status(), path).toBe(307)
      expect(await response.text(), path).not.toContain(business)
    }
  })

  test('lands a visitor on the home page', async ({ page }) => {
    await page.goto('/card')
    await expect(page).toHaveURL(/\/$/)
  })
})

test.describe('/card with a token', () => {
  test('business: Call, Text and Save contact carry the n8builds number, never the cell', async ({ page }) => {
    const k = await tokenFor('business')
    const response = await page.goto(`/card?k=${k}`)
    await expect(page.getByRole('link', { name: 'Call' })).toHaveAttribute('href', `tel:${business}`)
    await expect(page.getByRole('link', { name: 'Text' })).toHaveAttribute('href', `sms:${business}`)
    await expect(page.getByRole('link', { name: /Save my contact/ })).toHaveAttribute('href', `/card/nathan-watkins.vcf?k=${k}`)
    expect(await response!.text()).not.toContain(personal)
    expect(response!.headers()['cache-control']).toMatch(/no-store/)
  })

  test('personal: the cell, never the n8builds number', async ({ page, request }) => {
    const k = await tokenFor('personal')
    const response = await page.goto(`/card?k=${k}`)
    await expect(page.getByRole('link', { name: 'Call' })).toHaveAttribute('href', `tel:${personal}`)
    expect(await response!.text()).not.toContain(business)
    const vcard = await (await request.get(`/card/nathan-watkins.vcf?k=${k}`)).text()
    expect(vcard).toContain(`\r\nTEL;TYPE=CELL,VOICE:${personal}\r\n`)
    expect(vcard).not.toContain(business)
  })

  test('printed: the printed card’s own link and a printed token show no number at all', async ({ page }) => {
    for (const path of ['/card?src=card', '/card?src=pdf', `/card?k=${await tokenFor('printed')}`]) {
      const response = await page.goto(path)
      await expect(page.getByRole('link', { name: /Save my contact/ }), path).toBeVisible()
      await expect(page.getByRole('link', { name: 'Call' }), path).toHaveCount(0)
      const html = await response!.text()
      expect(html, path).not.toContain(business)
      expect(html, path).not.toContain(personal)
    }
  })

  test('still fits one phone screen with the extra row of buttons', async ({ page }) => {
    const k = await tokenFor('business')
    for (const size of [
      { width: 390, height: 844 },
      { width: 360, height: 740 },
      { width: 320, height: 568 },
    ]) {
      await page.setViewportSize(size)
      await page.goto(`/card?k=${k}`)
      const overflow = await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight)
      expect(overflow, `${size.width}x${size.height}`).toBeLessThanOrEqual(0)
    }
  })
})

test.describe('the card app (/card/show)', () => {
  test('is locked without a session, with no link or number in the page', async ({ page }) => {
    const response = await page.goto('/card/show')
    await expect(page.getByRole('button', { name: 'Unlock with passkey' })).toBeVisible()
    await expect(codeFrame(page)).toHaveCount(0)
    const html = await response!.text()
    for (const secret of [business, personal, '/card?k=']) expect(html).not.toContain(secret)
  })

  test('makes links only for an unlocked session', async ({ request }) => {
    const locked = await request.post('/api/card/link', { data: { kind: 'business' } })
    expect(locked.status()).toBe(401)
    const forged = await request.post('/api/card/link', { data: { kind: 'personal' }, headers: { cookie: `${SESSION_COOKIE}=AQ.AAAAAAAAAAAAAAAAAAAAAA` } })
    expect(forged.status()).toBe(401)
  })

  test('adds a passkey only with the enrollment code', async ({ request }) => {
    for (const code of [undefined, '', 'wrong-code', `${env.CARD_ENROLL_CODE}x`]) {
      const response = await request.post('/api/card/passkey/register', { data: { step: 'options', code } })
      expect(response.status(), String(code)).toBe(403)
      expect(await response.json()).toEqual({ error: 'That code is not right.' })
    }
  })

  test('is installable: a standalone manifest with the n8 icons', async ({ page, request }) => {
    await page.goto('/card/show')
    await expect(page.locator('link[rel="manifest"]')).toHaveAttribute('href', '/card/show/manifest.webmanifest')
    const manifest = await (await request.get('/card/show/manifest.webmanifest')).json()
    expect(manifest).toMatchObject({ start_url: '/card/show', scope: '/card/show', display: 'standalone' })
    expect(manifest.icons.map((i: { sizes: string }) => i.sizes)).toEqual(['192x192', '512x512'])
    for (const icon of manifest.icons) expect((await request.get(icon.src)).status()).toBe(200)
  })

  test('opens on Personal, switches to n8builds and back without asking again', async ({ page, context }) => {
    await signIn(context)
    await page.goto('/card/show')
    const frame = codeFrame(page)
    await expect(frame).toHaveAttribute('data-card-kind', 'personal')
    const personalLink = (await frame.getAttribute('data-card-link'))!
    expect(personalLink).toMatch(/\/card\?k=[\w-]+\.[\w-]+$/)
    await expect(page.locator('[data-card-lifetime]')).toHaveText('This code works for 7 days')
    await expect(page.getByRole('group').getByRole('button')).toHaveText(['Personal', 'n8builds', 'Tech for Pros'])

    const asked: string[] = []
    page.on('request', (r) => {
      if (r.url().endsWith('/api/card/link')) asked.push(r.method())
    })
    const businessButton = page.getByRole('button', { name: 'n8builds' })
    await expect(async () => {
      await businessButton.click()
      await expect(frame).toHaveAttribute('data-card-kind', 'business', { timeout: 1000 })
    }).toPass()
    const businessLink = (await frame.getAttribute('data-card-link'))!
    expect(businessLink).not.toBe(personalLink)
    expect(asked).toEqual(['POST'])

    // Back to Personal: the kept link, instantly, no new request.
    await page.getByRole('button', { name: 'Personal' }).click()
    await expect(frame).toHaveAttribute('data-card-link', personalLink)
    await businessButton.click()
    await expect(frame).toHaveAttribute('data-card-link', businessLink)
    await page.waitForTimeout(300)
    expect(asked).toEqual(['POST'])

    // Each link opens the card with its own number.
    await page.goto(new URL(personalLink).pathname + new URL(personalLink).search)
    await expect(page.getByRole('link', { name: 'Call' })).toHaveAttribute('href', `tel:${personal}`)
    await page.goto(new URL(businessLink).pathname + new URL(businessLink).search)
    await expect(page.getByRole('link', { name: 'Call' })).toHaveAttribute('href', `tel:${business}`)
  })

  test('Tech for Pros shows the fixed techforpros.com/card code and asks the server for nothing', async ({ page, context }) => {
    await signIn(context)
    await page.clock.install()
    await page.goto('/card/show')
    const frame = codeFrame(page)
    await expect(frame).toHaveAttribute('data-card-kind', 'personal')
    const asked: string[] = []
    page.on('request', (r) => {
      if (r.url().endsWith('/api/card/link')) asked.push(r.method())
    })

    const button = page.getByRole('button', { name: 'Tech for Pros' })
    await expect(async () => {
      await button.click()
      await expect(frame).toHaveAttribute('data-card-kind', 'techforpros', { timeout: 1000 })
    }).toPass()
    await expect(frame).toHaveAttribute('data-card-link', 'https://techforpros.com/card')
    await expect(page.getByRole('img', { name: 'QR code: my Tech for Pros card' })).toBeVisible()
    await expect(page.getByRole('link', { name: /Open the card/ })).toHaveAttribute('href', 'https://techforpros.com/card')
    // The Tech for Pros mark sits in the code's hole, not the n8 mark.
    await expect(frame.locator('svg image')).toHaveAttribute('href', '/brands/techforpros.webp')

    // No refresh for it: not on the five-minute timer, not when the app comes back on screen.
    await page.clock.fastForward(11 * 60 * 1000)
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
    await page.waitForTimeout(500)
    expect(asked).toEqual([])
    await expect(frame).toHaveAttribute('data-card-link', 'https://techforpros.com/card')

    await expect(page.locator('[data-card-lifetime]')).toHaveText('Always works')
    // To n8builds, which has no link yet: a fresh signed link.
    const businessButton = page.getByRole('button', { name: 'n8builds' })
    await expect(async () => {
      await businessButton.click()
      await expect(frame).toHaveAttribute('data-card-kind', 'business', { timeout: 1000 })
    }).toPass()
    expect(await frame.getAttribute('data-card-link')).toMatch(/\/card\?k=[\w-]+\.[\w-]+$/)
    expect(await frame.locator('svg image').getAttribute('href')).not.toBe('/brands/techforpros.webp')
    expect(asked).toContain('POST')
  })

  test('the three-way switch fits a 360px phone with 44px targets', async ({ page, context }) => {
    await signIn(context)
    await page.setViewportSize({ width: 360, height: 740 })
    await page.goto('/card/show')
    for (const name of ['Personal', 'n8builds', 'Tech for Pros']) {
      const box = (await page.getByRole('button', { name }).boundingBox())!
      expect(box.height, name).toBeGreaterThanOrEqual(44)
      expect(box.x, name).toBeGreaterThanOrEqual(0)
      expect(box.x + box.width, name).toBeLessThanOrEqual(360)
      // The label sits on one line inside its button.
      const label = await page.getByRole('button', { name }).evaluate((el) => el.scrollWidth <= el.clientWidth)
      expect(label, name).toBe(true)
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0)
  })

  test('copies a share link of the chosen kind', async ({ page, context, browserName }) => {
    test.skip(browserName !== 'chromium', 'Clipboard permissions are Chromium’s')
    await context.grantPermissions(['clipboard-read', 'clipboard-write'])
    await signIn(context)
    await page.goto('/card/show')
    const link = await codeFrame(page).getAttribute('data-card-link')
    await expect(async () => {
      await page.getByRole('button', { name: 'Copy share link' }).click()
      await expect(page.getByText('Link copied')).toBeVisible({ timeout: 1000 })
    }).toPass()
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(link)
  })

  test('makes a fresh link every five minutes while open', async ({ page, context }) => {
    await signIn(context)
    await page.clock.install()
    await page.goto('/card/show')
    const frame = codeFrame(page)
    const first = await frame.getAttribute('data-card-link')
    const asked: string[] = []
    page.on('request', (r) => {
      if (r.url().endsWith('/api/card/link')) asked.push(r.method())
    })
    // Jumps rather than runs the clock: the backdrop's animation frames would make running it slow.
    // Nothing is asked for before five minutes pass.
    await page.clock.fastForward(4 * 60 * 1000)
    expect(asked).toEqual([])
    // Five minutes in (once the app has hydrated and set its timer), a new link replaces the first.
    await expect(async () => {
      await page.clock.fastForward(60 * 1000 + 1000)
      expect(await frame.getAttribute('data-card-link')).not.toBe(first)
    }).toPass({ timeout: 20_000 })
    expect(asked[0]).toBe('POST')
    await expect(frame).toHaveAttribute('data-card-kind', 'personal')
  })
})

// Adding passkeys changes the test server's database (the local D1 of
// `npm run db:migrate:local`), so these run in order, on one project only, from
// an empty passkey table.
test.describe('enrolling a passkey (/card/show)', () => {
  test.describe.configure({ mode: 'serial' })

  test.beforeAll(async ({}, testInfo) => {
    test.skip(testInfo.project.name !== 'chromium', 'Changes the shared database: one project is enough')
    test.skip(!existsSync(join(process.cwd(), '.wrangler')), 'No local database to reset (a remote run)')
    execFileSync('npx', ['wrangler', 'd1', 'execute', 'n8builds-waitlist', '--local', '--command', 'DELETE FROM card_passkeys'], { stdio: 'ignore' })
  })

  const options = (request: APIRequestContext, cookie?: string) =>
    request.post('/api/card/passkey/register', { data: { step: 'options', code: env.CARD_ENROLL_CODE }, headers: cookie ? { cookie } : {} })

  test('with no passkey yet, the code alone may start one', async ({ request }) => {
    expect((await options(request)).status()).toBe(200)
  })

  test('enrolls a passkey with the code, then unlocks with it alone', async ({ page, context }) => {
    await virtualAuthenticator(page)
    await page.goto('/card/show')

    // The wrong code is refused before any passkey prompt.
    await page.getByRole('button', { name: 'First time on this phone?' }).click()
    await page.getByLabel('Setup code').fill('not-the-code')
    await page.getByRole('button', { name: 'Add a passkey on this phone' }).click()
    await expect(page.getByText('That code is not right.')).toBeVisible()

    await page.getByLabel('Setup code').fill(env.CARD_ENROLL_CODE)
    await page.getByRole('button', { name: 'Add a passkey on this phone' }).click()
    await expect(codeFrame(page)).toHaveAttribute('data-card-kind', 'personal')

    // Locked again (the session cookie gone): the passkey alone opens it.
    await context.clearCookies()
    await page.reload()
    await page.getByRole('button', { name: 'Unlock with passkey' }).click()
    await expect(codeFrame(page)).toHaveAttribute('data-card-kind', 'personal')
  })

  test('once a passkey exists, the code alone is refused like a wrong one', async ({ request }) => {
    const response = await options(request)
    expect(response.status()).toBe(403)
    expect(await response.json()).toEqual({ error: 'That code is not right.' })
    // A forged session does not help.
    expect((await options(request, `${SESSION_COOKIE}=AQ.AAAAAAAAAAAAAAAAAAAAAA`)).status()).toBe(403)
  })

  test('once a passkey exists, the code with a valid session adds another phone', async ({ request }) => {
    const session = (await mintSession({ env }))!
    expect((await options(request, `${SESSION_COOKIE}=${session.value}`)).status()).toBe(200)
  })
})

// The build the test server runs was made with both numbers in its environment
// (playwright.config.ts): neither may end up in it, as both are read per request.
test('the build output holds neither number', async () => {
  const root = join(process.cwd(), '.next')
  test.skip(!existsSync(join(root, 'BUILD_ID')), 'No local build to read (a remote run)')
  const hits: string[] = []
  const needles = [business, personal, business.slice(2), personal.slice(2)]
  const walk = (dir: string) => {
    for (const name of readdirSync(dir)) {
      const path = join(dir, name)
      // The build's own cache is not served.
      if (path === join(root, 'cache') || path === join(root, 'dev')) continue
      if (statSync(path).isDirectory()) walk(path)
      else {
        const text = readFileSync(path, 'latin1')
        for (const needle of needles) if (text.includes(needle)) hits.push(`${path}: ${needle.endsWith('99') ? 'personal' : 'business'}`)
      }
    }
  }
  walk(root)
  expect(hits).toEqual([])
})
