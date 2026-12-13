import { test, expect } from '@playwright/test'

/**
 * The template offer (components/layout/SiteFooter.tsx): "Don't have a site?
 * Use mine as a template", moved from the Lab to the footer on 2026-12-12.
 */

test.use({ contextOptions: { reducedMotion: 'reduce' } })

test('the footer offers both sites as templates; the Lab no longer has a template part', { tag: '@smoke' }, async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('#template')).toHaveCount(0)
  const offer = page.locator('[data-template-offer]')
  await offer.scrollIntoViewIfNeeded()
  await expect(offer).toContainText("Don't have a site? Use mine as a template.")
  const repos = [
    ['Personal site', 'https://github.com/n8watkins/n8builds-web'],
    ['Developer portfolio', 'https://github.com/n8watkins/dev-portfolio'],
  ] as const
  for (const [name, href] of repos) {
    const link = offer.getByRole('link', { name: new RegExp(`^${name}`) })
    await expect(link).toHaveAttribute('href', href)
    await expect(link).toHaveAttribute('target', '_blank')
  }
  await expect(offer.getByRole('link', { name: 'How the site is built' })).toHaveAttribute('href', '/builds/n8builds')
})

test('it sits on every page, not only the homepage', async ({ page }) => {
  await page.goto('/privacy')
  await expect(page.locator('[data-template-offer]')).toHaveCount(1)
})
