import { test, expect, type Page } from '@playwright/test'

/**
 * The Loadout's order (owner, 2026-12-13: "the loadout setup should start with
 * the ai kit. then the tech stack then what ive built and then the dev setup as
 * a kinda round off"), wherever its parts appear: the homepage's Loadout, its
 * parts in the homepage sidebar (tests/e2e/home-sidebar.spec.ts checks the
 * rail itself), and /loadout's parts, pills and side rail.
 */

test.use({ contextOptions: { reducedMotion: 'reduce' } })

/** The ids' tops on the page, in the order given. */
const tops = (page: Page, ids: string[]) =>
  page.evaluate((ids) => ids.map((id) => document.getElementById(id)!.getBoundingClientRect().top + window.scrollY), ids)

const HOME_PARTS = ['ai-kit', 'default-stack', 'tools-i-built', 'my-setup']

for (const path of ['/', '/preview/sidebar']) {
  test(`${path}: the Loadout runs AI kit, tech stacks, what I've built, then the dev setup`, async ({ page }) => {
    await page.goto(path)
    const loadout = page.locator('#loadout')
    await expect(loadout.locator('h3')).toHaveText(['AI kit', 'My tech stacks', "Apps and tools I've built", 'Dev setup'])
    // Measured once hydrated: under reduced motion the AI kit's rows become wrapped grids then
    // (components/magicui/marquee.tsx), and the band grows by about 900px. Read across that, the
    // band's box came from before and the dev setup's from after (WebKit, 2026-12-18 nightly).
    await expect(loadout.getByRole('region', { name: 'AI agents' })).toBeVisible()
    const at = await tops(page, HOME_PARTS)
    expect([...at].sort((a, b) => a - b)).toEqual(at)
    // The dev setup is the band's last part.
    const [band, setup] = await Promise.all([page.locator('#loadout').boundingBox(), page.locator('#my-setup').boundingBox()])
    expect(setup!.y + setup!.height).toBeLessThanOrEqual(band!.y + band!.height)
    expect(setup!.y).toBeGreaterThan((await page.locator('#tools-i-built').boundingBox())!.y)
  })
}

test("the sidebar lists the Loadout's parts in the page's order", async ({ page }) => {
  await page.goto('/')
  const hrefs = await page
    .locator('nav[data-testid="home-sidebar"] a[href="#loadout-band"] + div a')
    .evaluateAll((els) => els.map((el) => el.getAttribute('href')))
  expect(hrefs).toEqual(HOME_PARTS.map((id) => `#${id}`))
})

test('/loadout: the AI kit first and the dev setup as the round-off, in its parts, pills and rail', async ({ page }) => {
  await page.goto('/loadout')
  const order = ['workflow', 'in-apps', 'stacks', 'tools-i-built', 'dev-setup', 'tools-i-use', 'gear']
  expect(await page.locator('[data-loadout-part]').evaluateAll((els) => els.map((el) => el.id))).toEqual(order)
  const hrefs = order.map((id) => `#${id}`)
  expect(await page.getByRole('navigation', { name: 'Loadout sections' }).getByRole('link').evaluateAll((els) => els.map((el) => el.getAttribute('href')))).toEqual(hrefs)
  // The rail waits to show (and is desktop only), so read it from the page.
  expect(await page.locator('nav[aria-label="Loadout contents"] a').evaluateAll((els) => els.map((el) => el.getAttribute('href')))).toEqual(hrefs)
  // How I work with AI leads, right under the header: it fades in with it, not on a scroll reveal.
  await expect(page.locator('#workflow .reveal')).toHaveCount(0)
  await expect(page.getByRole('heading', { level: 2, name: 'How I work with AI' })).toBeVisible()
})
