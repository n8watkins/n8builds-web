import { test, expect, type Page } from '@playwright/test'
import { contentLeft, expectCleanJump, expectSwitchAtIconMidline, labelLines, placeIcon, railShape } from './section-rail'

/**
 * The homepage Loadout's floating side nav (components/sections/HomeLoadoutNav.tsx,
 * on components/ui/SectionRail.tsx, the same rail as the Lab's; the owner's
 * ask, 2026-11-02): a desktop-only rail in the left gutter of the Loadout band
 * (after People I follow) that marks the part on screen (Dev setup, AI kit,
 * Default stack, Apps and tools I've built; the dev setup line leads since round 3
 * of 2026-11-02) and jumps to it. It lives in its
 * own band, several bands below the Lab, so it never shows with the Lab's.
 */

test.use({ contextOptions: { reducedMotion: 'reduce' } })

const PARTS = [
  { id: 'my-setup', label: 'Dev setup' },
  { id: 'ai-kit', label: 'AI kit' },
  { id: 'default-stack', label: 'Tech stacks' },
  { id: 'tools-i-built', label: "What I've built" },
] as const

const rail = (page: Page) => page.getByRole('navigation', { name: 'Loadout contents' })
const labRail = (page: Page) => page.getByRole('navigation', { name: 'Lab contents' })
// The rail fades in (and out) on a frame after the scroll; a loaded CI machine (WebKit especially) can take
// several seconds to run that frame, so hiding gets the same budget as showing.
const SHOW = { timeout: 15_000 }

/** Open the homepage and wait until the rail's script is running (see the Lab's spec). */
async function openHome(page: Page) {
  await page.goto('/')
  await expect(page.getByTestId('home-loadout-nav')).toHaveAttribute('data-ready', '', {
    timeout: 20_000,
  })
}

/**
 * Scroll so the element's top sits `top` px from the window's top (by default
 * where a jump lands it, under the navbar), and keep at it until it stays
 * there: images and reveals above can still shift the layout just after.
 */
async function place(page: Page, id: string, top = 80) {
  await expect
    .poll(
      () =>
        page.evaluate(
          ([id, top]) => {
            const el = document.getElementById(id as string)!
            const now = el.getBoundingClientRect().top
            if (Math.abs(now - (top as number)) <= 2) return true
            window.scrollTo({ top: now + window.scrollY - (top as number), behavior: 'instant' })
            return false
          },
          [id, top] as const
        ),
      { timeout: 20_000 }
    )
    .toBe(true)
  // An instant programmatic scroll may not fire a scroll event in every engine; the rail listens for one.
  await page.evaluate(() => window.dispatchEvent(new Event('scroll')))
}

test.describe('at 1440px', () => {
  test.use({ viewport: { width: 1440, height: 900 } })

  // Round 9 of 2026-11-09 (owner): the heading's hammer and the rail's swing together.
  test("the rail's hammer swings in time with the heading's", async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'no-preference' })
    const page = await context.newPage()
    await openHome(page)
    await place(page, 'tools-i-built', 400)
    await expect(rail(page).locator('[aria-current]')).toHaveAccessibleName("What I've built")
    // Each copy's animation starts on its own beat; the page's clock (PartIconClock) re-times it
    // to the document's origin when its `animationstart` fires, which comes after the animation's
    // 0.2s delay, later on a busy machine. So wait for that state, not for a time: both copies
    // running and both re-timed (startTime 0). Their phases are read in one evaluate, one instant.
    const beats = () =>
      page.evaluate(() => {
        const running = [...document.querySelectorAll('.part-icon-hammer .hammer-head')]
          .flatMap((g) => g.getAnimations())
          .filter((a) => a.playState === 'running')
        return { retimed: running.length === 2 && running.every((a) => a.startTime === 0), phases: running.map((a) => Math.round(Number(a.currentTime) % 2400)) }
      })
    await expect.poll(async () => (await beats()).retimed, { message: 'both hammers running and on the page clock' }).toBe(true)
    const [a, b] = (await beats()).phases
    // Apart on the 2.4s loop, either way round: 2399 and 3 are 4ms apart, not 2396.
    const apart = Math.abs(a - b)
    expect(Math.min(apart, 2400 - apart)).toBeLessThan(50)
    await context.close()
  })

  test("a part's rail item lights as its heading icon crosses the middle of the window", { tag: '@cross-browser' }, async ({ page }) => {
    await openHome(page)
    await placeIcon(page, PARTS[0].id, -12)
    await expect(rail(page)).toBeVisible(SHOW)
    await expectSwitchAtIconMidline(page, rail(page), PARTS)
  })

  // Round 12 of 2026-11-09 (owner): the heading's hammer and the rail's run together and stop
  // together: both while the rail marks Apps and tools I've built, which it does once the heading's
  // icon reaches the middle of the window.
  test("the heading's hammer runs only while the rail marks Apps and tools I've built, together with the rail's", async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'no-preference' })
    const page = await context.newPage()
    await openHome(page)
    const heading = page.locator('#tools-i-built [data-part-icon] .part-icon-hammer')
    const railHammer = rail(page).locator('.part-icon-hammer')
    const swinging = (icon: typeof heading) =>
      icon.locator('.hammer-head').evaluate((g) => g.getAnimations().some((a) => a.playState === 'running'))
    // In view but under the middle line: the rail marks Tech stacks, so neither hammer swings.
    await placeIcon(page, 'tools-i-built', 300)
    await expect(rail(page).locator('[aria-current]')).toHaveAccessibleName('Tech stacks')
    await page.waitForTimeout(300)
    expect(await swinging(heading)).toBe(false)
    expect(await swinging(railHammer)).toBe(false)
    // Over the line: the rail marks it, and both swing.
    await placeIcon(page, 'tools-i-built', -12)
    await expect(rail(page).locator('[aria-current]')).toHaveAccessibleName("What I've built")
    await expect.poll(() => swinging(heading)).toBe(true)
    await expect.poll(() => swinging(railHammer)).toBe(true)
    // Back under it: both stop.
    await placeIcon(page, 'tools-i-built', 120)
    await expect(rail(page).locator('[aria-current]')).toHaveAccessibleName('Tech stacks')
    await expect.poll(() => swinging(heading)).toBe(false)
    await expect.poll(() => swinging(railHammer)).toBe(false)
    await context.close()
  })

  test('shows only in the Loadout band, never with the Lab rail, and marks the part being read', { tag: '@cross-browser' }, async ({
    page,
  }) => {
    await openHome(page)
    const nav = rail(page)
    // In the Lab: the Lab's rail, not this one.
    await place(page, 'featured')
    await expect(labRail(page)).toBeVisible(SHOW)
    await expect(nav).toBeHidden()
    // Between the two (People I follow): neither.
    await place(page, 'people')
    await expect(nav).toBeHidden(SHOW)
    await expect(labRail(page)).toBeHidden(SHOW)

    for (const part of PARTS.slice(0, 3)) {
      await place(page, part.id)
      await expect(nav).toBeVisible(SHOW)
      await expect(nav).toBeInViewport()
      await expect(labRail(page)).toBeHidden(SHOW)
      await expect(nav.locator('[aria-current]'), part.id).toHaveAccessibleName(part.label)
      await expect(nav.locator('[aria-current]')).toHaveCount(1)
    }
    for (const [i, part] of PARTS.entries())
      await expect(nav.getByRole('link').nth(i)).toHaveAccessibleName(part.label)
    // Apps and tools I've built closes the band: scrolled to it, it is the part
    // marked, the rail riding out with the band's foot, never below it.
    await place(page, 'tools-i-built', 400)
    await expect(nav.locator('[aria-current]')).toHaveAccessibleName("What I've built")
    const box = (await nav.boundingBox())!
    const bandBottom = await page
      .locator('#loadout-band')
      .evaluate((band) => band.getBoundingClientRect().bottom)
    expect(box.y + box.height).toBeLessThanOrEqual(bandBottom + 1)
    // Past the band (the foot of the page, under the contact form, which follows it
    // directly since Work with me left on 2026-11-08) it is gone.
    await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }))
    await expect(nav).not.toBeInViewport()
  })

  test('appears once the Loadout reaches the middle of the window, level with its first part', { tag: '@cross-browser' }, async ({ page }) => {
    await openHome(page)
    const nav = rail(page)
    // The band's heading on screen, the dev setup's heading still in the lower half: no rail.
    // (Since round 8 of 2026-11-09 the setup is a card with its own heading, which the rail lines up with.)
    await place(page, 'my-setup-title', 620)
    await page.waitForTimeout(300)
    await expect(nav).toBeHidden()
    await place(page, 'my-setup-title', 470)
    await page.waitForTimeout(300)
    await expect(nav).toBeHidden()
    // The first part reaches the middle of the window (owner, 2026-11-02): the rail shows, level with it, whole.
    await place(page, 'my-setup-title', 448)
    await expect(nav).toBeVisible(SHOW)
    await expect(nav).toBeInViewport({ ratio: 1 })
    const kitTop = await page.locator('#my-setup-title').evaluate((el) => el.getBoundingClientRect().top)
    expect(Math.abs((await nav.boundingBox())!.y - kitTop)).toBeLessThanOrEqual(3)
  })

  test('a click jumps to the part, below the sticky navbar, and marks it', { tag: '@cross-browser' }, async ({ page }) => {
    test.setTimeout(60_000)
    await openHome(page)
    await place(page, 'ai-kit')
    const nav = rail(page)
    await expect(nav).toBeVisible(SHOW)
    for (const part of [PARTS[3], PARTS[1], PARTS[0]]) {
      await nav.getByRole('link', { name: part.label, exact: true }).click()
      await expect(page).toHaveURL(new RegExp(`#${part.id}$`))
      // The first row lands on the band's top, its title in view (round 5 of 2026-11-02).
      const [landOn, top] = part === PARTS[0] ? ['loadout-band', 69] : [part.id, 80]
      await expect
        .poll(() =>
          page.locator(`#${landOn}`).evaluate((el) => Math.round(el.getBoundingClientRect().top))
        )
        .toBe(top)
      await expect(nav.getByRole('link', { name: part.label, exact: true })).toHaveAttribute(
        'aria-current',
        'location'
      )
    }
  })
})

for (const width of [1280, 1366, 1440, 1536, 1920]) {
  test(`at ${width}px it sits beside the Loadout without overlapping it or scrolling sideways`, { tag: width === 1280 ? '@cross-browser' : [] }, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 })
    await openHome(page)
    const nav = rail(page)
    const shape = await railShape(page)
    if (!shape.rail) {
      // Just under the breakpoint (WebKit at 1280px): no rail, so nothing to overlap.
      await place(page, 'ai-kit')
      await expect(page.getByTestId('home-loadout-nav')).toBeHidden()
      return
    }
    for (const part of PARTS.slice(0, 3)) {
      await place(page, part.id)
      await expect(nav).toBeInViewport({ timeout: 15_000 })
      const navBox = (await nav.boundingBox())!
      expect(navBox.x, 'inside the window').toBeGreaterThanOrEqual(8)
      const left = await contentLeft(page.locator(`#${part.id}`))
      expect(left, `${part.id} has content on screen`).toBeLessThan(width)
      expect(navBox.x + navBox.width, `${part.id} content`).toBeLessThanOrEqual(left - 8)
    }
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)
    ).toBe(true)
    if (shape.labels) await expect(nav.getByText('Loadout', { exact: true })).toBeVisible()
    else await expect(nav.getByText('Loadout', { exact: true })).toBeHidden()
    expect(await labelLines(nav), 'lines per label').toEqual(PARTS.map(() => 1))
  })
}

test('works without JavaScript: plain links to the parts', async ({ browser }) => {
  const context = await browser.newContext({
    javaScriptEnabled: false,
    viewport: { width: 1440, height: 900 },
  })
  const page = await context.newPage()
  await page.goto('/')
  const links = rail(page).getByRole('link')
  for (const [i, part] of PARTS.entries()) {
    await expect(links.nth(i)).toHaveAccessibleName(part.label)
    await expect(links.nth(i)).toHaveAttribute('href', `#${part.id}`)
  }
  await context.close()
})

test('is absent on a phone and a tablet', async ({ page }) => {
  for (const width of [390, 820]) {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/')
    await place(page, 'ai-kit')
    await expect(rail(page)).toBeHidden()
    await expect(page.getByTestId('home-loadout-nav')).toBeHidden()
  }
})

test.describe('with motion', () => {
  test.use({ viewport: { width: 1440, height: 900 }, contextOptions: { reducedMotion: 'no-preference' } })

  test('a click scrolls at once and lights only the clicked part on the way', { tag: '@cross-browser' }, async ({ page }) => {
    await openHome(page)
    await place(page, 'tools-i-built')
    const nav = rail(page)
    await expect(nav).toBeVisible(SHOW)
    // Up past the default stack and the AI kit, neither of which may light up.
    await expectCleanJump(page, nav, 'Dev setup', 'my-setup', { selector: '#loadout-band', top: 69 })
  })
})
