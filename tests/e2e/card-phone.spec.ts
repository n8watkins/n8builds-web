import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { test, expect, type APIRequestContext, type Page } from '@playwright/test'
import { E2E_ACCESS, E2E_CARD_PHONES } from '../e2e-env'
import { accessClaims, accessSigner, type AccessSigner } from './access-token'

/**
 * The card's phone numbers (lib/card-phone.ts), against the test server, which
 * has fake CARD_PHONE_BUSINESS and CARD_PHONE_PERSONAL values and an Access
 * team of its own (playwright.config.ts): the n8builds number is on the public
 * card; the personal one only reaches a request with a valid Access token, on
 * /card/show and /card/show/personal.vcf, and never the build.
 */

const { business, personal } = E2E_CARD_PHONES
const PERSONAL_VCF = '/card/show/personal.vcf'
const ACCESS_HEADER = 'cf-access-jwt-assertion'

/** A signer whose public key the test server now lists as one of the team's keys. */
async function trustedSigner(request: APIRequestContext): Promise<AccessSigner> {
  const signer = await accessSigner()
  const added = await request.post('/api/test/access/cdn-cgi/access/certs', { data: signer.publicJwk })
  expect(added.status()).toBe(200)
  return signer
}

/** Taps "My contact" until the switch answers: a tap before hydration does nothing. */
async function showContact(page: Page) {
  const tab = page.getByRole('button', { name: 'My contact' })
  await expect(async () => {
    await tab.click()
    await expect(tab).toHaveAttribute('aria-pressed', 'true', { timeout: 500 })
  }).toPass()
}

const validToken = (signer: AccessSigner) => signer.sign(accessClaims(E2E_ACCESS.teamDomain, E2E_ACCESS.aud))

test.describe('the public card', () => {
  test('has Call and Text with the n8builds number, and no personal number', async ({ page }) => {
    const response = await page.goto('/card')
    await expect(page.getByRole('link', { name: 'Call' })).toHaveAttribute('href', `tel:${business}`)
    await expect(page.getByRole('link', { name: 'Text' })).toHaveAttribute('href', `sms:${business}`)
    await expect(page.getByRole('link', { name: /Save my contact/ })).toHaveAttribute('href', '/card/nathan-watkins.vcf')
    expect(await response!.text()).not.toContain(personal)
  })

  test('still fits one phone screen with the extra row of buttons', async ({ page }) => {
    for (const size of [
      { width: 390, height: 844 },
      { width: 360, height: 740 },
      { width: 320, height: 568 },
    ]) {
      await page.setViewportSize(size)
      await page.goto('/card')
      const overflow = await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight)
      expect(overflow, `${size.width}x${size.height}`).toBeLessThanOrEqual(0)
    }
  })
})

test.describe('the share screen', () => {
  test('shows the business contact with no choice to a request without Access', async ({ page }) => {
    const response = await page.goto('/card/show')
    expect(await response!.text()).not.toContain(personal)
    await showContact(page)
    await expect(page.getByRole('img', { name: 'QR code: scan to save my contact' })).toBeVisible()
    await expect(page.getByRole('group', { name: 'Which number the contact carries' })).toHaveCount(0)
  })

  test('ignores a token Access did not sign', async ({ page, request }) => {
    const stranger = await accessSigner()
    await page.setExtraHTTPHeaders({ [ACCESS_HEADER]: await stranger.sign(accessClaims(E2E_ACCESS.teamDomain, E2E_ACCESS.aud)) })
    await page.goto('/card/show')
    await expect(page.getByRole('group', { name: 'Which number the contact carries' })).toHaveCount(0)
    expect((await request.get(PERSONAL_VCF, { headers: { [ACCESS_HEADER]: await stranger.sign(accessClaims(E2E_ACCESS.teamDomain, E2E_ACCESS.aud)) } })).status()).toBe(404)
  })

  test('offers Business | Personal to the owner signed in through Access', async ({ page, request }) => {
    const token = await validToken(await trustedSigner(request))
    await page.setExtraHTTPHeaders({ [ACCESS_HEADER]: token })
    const response = await page.goto('/card/show')
    // Made for this one request: no browser or edge cache may keep it.
    expect(response!.headers()['cache-control']).toMatch(/no-store/)

    await showContact(page)
    const choice = page.getByRole('group', { name: 'Which number the contact carries' })
    await expect(choice).toBeVisible()
    const save = page.getByRole('link', { name: 'Save contact' })
    const businessButton = choice.getByRole('button', { name: 'Business' })
    const personalButton = choice.getByRole('button', { name: 'Personal' })

    await expect(businessButton).toHaveAttribute('aria-pressed', 'true')
    await expect(save).toHaveAttribute('href', '/card/nathan-watkins.vcf')
    const businessCode = await page.getByRole('img', { name: /business number/ }).locator('path').first().getAttribute('d')

    await personalButton.click()
    await expect(personalButton).toHaveAttribute('aria-pressed', 'true')
    await expect(save).toHaveAttribute('href', PERSONAL_VCF)
    const personalCode = await page.getByRole('img', { name: /personal number/ }).locator('path').first().getAttribute('d')
    expect(personalCode).not.toBe(businessCode)
  })
})

test.describe('/card/show/personal.vcf', () => {
  test('is a 404 without an Access token', async ({ request }) => {
    const response = await request.get(PERSONAL_VCF)
    expect(response.status()).toBe(404)
    expect(await response.text()).not.toContain(personal)
  })

  test('is a 404 for a token of another application or an expired one', async ({ request }) => {
    const signer = await trustedSigner(request)
    for (const claims of [
      accessClaims(E2E_ACCESS.teamDomain, 'another-app'),
      accessClaims(E2E_ACCESS.teamDomain, E2E_ACCESS.aud, { exp: Math.floor(Date.now() / 1000) - 600 }),
    ]) {
      expect((await request.get(PERSONAL_VCF, { headers: { [ACCESS_HEADER]: await signer.sign(claims) } })).status()).toBe(404)
    }
  })

  test('is the personal contact with a valid Access token, kept by no cache', async ({ request }) => {
    const token = await validToken(await trustedSigner(request))
    const response = await request.get(PERSONAL_VCF, { headers: { [ACCESS_HEADER]: token } })
    expect(response.status()).toBe(200)
    expect(response.headers()['cache-control']).toBe('private, no-store')
    const body = await response.text()
    expect(body).toContain(`\r\nTEL;TYPE=CELL,VOICE:${personal}\r\n`)
    expect(body).not.toContain(business)
  })
})

// The build the test server runs was made with both numbers in its environment
// (playwright.config.ts): neither may end up in it, as both are read per request.
test('the build output holds neither number', async () => {
  const root = join(process.cwd(), '.next')
  test.skip(!existsSync(join(root, 'BUILD_ID')), 'No local build to read (a remote run)')
  const hits: string[] = []
  const walk = (dir: string) => {
    for (const name of readdirSync(dir)) {
      const path = join(dir, name)
      // The dev server's and the build's own caches are not served.
      if (path === join(root, 'cache') || path === join(root, 'dev')) continue
      if (statSync(path).isDirectory()) walk(path)
      else {
        const text = readFileSync(path, 'latin1')
        for (const phone of [business, personal, business.slice(2), personal.slice(2)]) if (text.includes(phone)) hits.push(`${path}: ${phone === personal || phone === personal.slice(2) ? 'personal' : 'business'}`)
      }
    }
  }
  walk(root)
  expect(hits).toEqual([])
})
