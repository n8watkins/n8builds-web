import { test, expect } from '@playwright/test'

/**
 * The extensions' tag pills show the mark of the thing they name (components/ui/TagPill.tsx,
 * lib/tagIcons.ts): VoiceDock's Chrome and Piper do, Kokoro and Local AI stay text-only,
 * and an icon never makes a pill taller than a text-only one.
 */
test('VoiceDock pills show icons for Chrome and Piper, text-only for the rest, all one height', async ({ page, isMobile }) => {
  await page.goto('/')
  const section = page.locator('#extensions')
  await section.scrollIntoViewIfNeeded()
  const pills = section.locator('[data-tag-pill]:visible')
  const voiceDock = pills.filter({ hasText: /^(Chrome|Piper|Kokoro|Local AI)$/ })
  await expect(voiceDock.first()).toBeVisible()
  const info = await voiceDock.evaluateAll((els) =>
    els.slice(0, 4).map((e) => ({ text: e.textContent, icon: !!e.querySelector('[data-tag-icon][aria-hidden="true"]'), h: e.getBoundingClientRect().height })),
  )
  const by = Object.fromEntries(info.map((i) => [i.text, i]))
  expect(by.Chrome.icon).toBe(true)
  expect(by.Piper.icon).toBe(true)
  expect(by.Kokoro.icon).toBe(false)
  expect(by['Local AI'].icon).toBe(false)
  const heights = info.map((i) => Math.round(i.h * 10))
  expect(new Set(heights).size, `pill heights ${heights} (mobile ${isMobile})`).toBe(1)
  // The pill's accessible text is just the tag.
  await expect(voiceDock.first()).toHaveText('Chrome')
})
