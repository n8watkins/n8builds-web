import { expect, type Page } from '@playwright/test'

/**
 * Waits until nothing on the homepage will move by itself any more. Its newsletter strip holds
 * its place until it hears whether sign-ups are open. They are not on the test server, so it then
 * goes, and everything below it moves up: a place measured before that is wrong after it.
 * (Live, sign-ups are open and nothing moves.) A page without the strip passes at once.
 */
export const homeSettled = (page: Page) =>
  // A just-started server can take several seconds to answer.
  expect(page.locator('[data-newsletter="strip"]')).toHaveCount(0, { timeout: 20_000 })
