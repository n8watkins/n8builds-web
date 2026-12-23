import type { Page } from '@playwright/test'

/**
 * Makes the page itself `width` wide, beside its scrollbar. WebKit measures
 * `min-width` without the scrollbar, so in a window of exactly 1280px it shows
 * the layout under the 1280px breakpoint. Call it with the page open.
 */
export async function setPageWidth(page: Page, width: number, height: number) {
  await page.setViewportSize({ width, height })
  const scrollbar = await page.evaluate(() => window.innerWidth - document.documentElement.clientWidth)
  if (scrollbar) await page.setViewportSize({ width: width + scrollbar, height })
}
