import { test, expect } from '@playwright/test'

/**
 * The footer's template offer ("Don't have a site? Use mine as a template", with
 * the personal site and developer portfolio repos) was removed on 2026-12-17
 * (owner: the sites are open source, whoever wants them can find them). The
 * footer keeps its "Source on GitHub" and "Developer portfolio" links.
 */

test.use({ contextOptions: { reducedMotion: 'reduce' } })

test('the footer has no template offer on the homepage or any other page', { tag: '@smoke' }, async ({ page }) => {
  for (const url of ['/', '/privacy']) {
    await page.goto(url)
    await expect(page.locator('[data-template-offer]')).toHaveCount(0)
    await expect(page.locator('footer')).not.toContainText("Don't have a site?")
  }
})
