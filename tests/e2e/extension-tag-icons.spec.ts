import { test, expect } from '@playwright/test'

/**
 * The extensions' tag pills show the mark of the thing they name (components/ui/TagPill.tsx,
 * lib/tagIcons.ts): VoiceDock's Chrome and Piper do, Kokoro (no official mark) stays text-only, TubeVault's yt-dlp shows YouTube's mark,
 * and an icon never makes a pill taller than a text-only one.
 */
test('VoiceDock pills show icons for Chrome and Piper, text-only for Kokoro, all one height', async ({ page, isMobile }) => {
  await page.goto('/')
  const section = page.locator('#extensions')
  await section.scrollIntoViewIfNeeded()
  const pills = section.locator('[data-tag-pill]:visible')
  const voiceDock = pills.filter({ hasText: /^(Chrome|Piper|Kokoro)$/ })
  await expect(voiceDock.first()).toBeVisible()
  const info = await voiceDock.evaluateAll((els) =>
    els.slice(0, 3).map((e) => ({ text: e.textContent, icon: !!e.querySelector('[data-tag-icon][aria-hidden="true"]'), h: e.getBoundingClientRect().height })),
  )
  const by = Object.fromEntries(info.map((i) => [i.text, i]))
  expect(by.Chrome.icon).toBe(true)
  expect(by.Piper.icon).toBe(true)
  expect(by.Kokoro.icon).toBe(false)
  const heights = info.map((i) => Math.round(i.h * 10))
  expect(new Set(heights).size, `pill heights ${heights} (mobile ${isMobile})`).toBe(1)
  // The pill's accessible text is just the tag.
  await expect(voiceDock.first()).toHaveText('Chrome')
})

test('the removed Local AI tag is gone and TubeVault shows yt-dlp with an icon', async ({ page }) => {
  await page.goto('/')
  const section = page.locator('#extensions')
  await section.scrollIntoViewIfNeeded()
  await expect(section.locator('[data-tag-pill]', { hasText: 'Local AI' })).toHaveCount(0)
  const ytdlp = section.locator('[data-tag-pill]:visible', { hasText: /^yt-dlp$/ }).first()
  await expect(ytdlp.locator('[data-tag-icon][aria-hidden="true"]')).toHaveCount(1)
})

test.describe('the Featured detail', () => {
  // Reduced motion, as tests/e2e/featured-detail.spec.ts: with motion the card still rises 40px into
  // place (the scroll reveal) just after the click scrolls it into view, so the button moved out from
  // under the pointer between press and release and the click landed on the section (Firefox).
  test.use({ contextOptions: { reducedMotion: 'reduce' } })

  test('pills show icons for OpenPing and Portfolio Rank tags', async ({ page }) => {
    for (const [slug, title, tags] of [
      ['openping', 'OpenPing', ['Cloudflare Workers', 'D1', 'React']],
      ['portfolio-rank', 'Portfolio Rank', ['Next.js', 'Cloudflare Workers', 'TypeScript']],
    ] as const) {
      await page.goto('/preview/sidebar')
      const open = page.getByRole('button', { name: `Details of ${title}` })
      await expect(open).toBeEnabled()
      await open.click()
      const d = page.locator('dialog[data-featured-dialog]')
      await expect(d).toHaveAttribute('data-featured-dialog', slug)
      const pills = d.locator('[data-detail-tags] [data-tag-pill]')
      await expect(pills).toHaveCount(tags.length)
      for (const tag of tags) {
        await expect(pills.filter({ hasText: tag }).locator('[data-tag-icon][aria-hidden="true"]'), `${slug} ${tag}`).toHaveCount(1)
      }
    }
  })
})
