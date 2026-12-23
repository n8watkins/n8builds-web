import { test, expect, type Locator, type Page } from '@playwright/test'
import { ai_agents, ai_tools } from '../../data/stack'
import { loadout } from '../../data/loadout'

/**
 * Hover and keyboard focus on the Loadout's tech stack items and the dev setup
 * picker (owner, 2026-12-13: "there should be some hover effects for hovering
 * over my tech stack"; "if I click on monitor, I want to see everything
 * listed. If I click Claude Code, I'd want to see all of the agents that I
 * use"). The effect lifts the tile and fades a glow in: transform and opacity
 * only, so nothing around it moves. The setup lists are on /preview/sidebar.
 */

const glow = (page: Page, selector: string) =>
  page.locator(selector).first().evaluate((el) => {
    const s = getComputedStyle(el, '::after')
    return { opacity: Number(s.opacity), translate: getComputedStyle(el).translate }
  })

async function layoutOf(page: Page, selector: string) {
  return page.evaluate((sel) => {
    // Rounded to a hundredth of a pixel: a lifted tile's box can measure 30.00006px, which is not a shift.
    const px = (n: number) => Math.round(n * 100) / 100
    const el = document.querySelector(sel)!
    const section = el.closest('section')!
    const r = el.getBoundingClientRect()
    return {
      sectionHeight: px(section.getBoundingClientRect().height),
      width: px(r.width),
      height: px(r.height),
      scrollWidth: document.documentElement.scrollWidth,
    }
  }, selector)
}

/**
 * Scrolls an item into view and waits for the scroll to stop, then for its block's
 * scroll reveal (components/ui/Reveal.tsx) to finish rising. The site scrolls
 * smoothly (globals.css), so a hover sent mid-glide landed on whatever slid under
 * the pointer: in CI the first chip's test hovered the fourth one. And the reveal
 * starts as the item comes into view, raising it 40px over 0.9s: a hover sent then
 * watched the chip rise off the resting pointer and lost it (/loadout, chromium).
 */
async function scrollToRest(locator: Locator) {
  await locator.scrollIntoViewIfNeeded()
  const page = locator.page()
  let last = Number.NaN
  await expect
    .poll(
      async () => {
        const y = await page.evaluate(() => window.scrollY)
        const still = y === last
        last = y
        return still
      },
      { intervals: [100] }
    )
    .toBe(true)
  await expect
    .poll(() =>
      locator.evaluate((el) => {
        const reveals = []
        for (let at = el.closest('.reveal'); at; at = at.parentElement?.closest('.reveal') ?? null) reveals.push(at)
        return reveals.every((r) => r.hasAttribute('data-revealed') && r.getAnimations().length === 0)
      })
    )
    .toBe(true)
}

test.describe('hover on the tech stack items', () => {
  test('home: hovering a stack item lifts the whole item, glows and takes the accent, with no layout shift', async ({ page, isMobile }) => {
    test.skip(isMobile, 'touch screens have no hover')
    await page.goto('/')
    const item = page.locator('#default-stack [data-default-tool]').first()
    await scrollToRest(item)
    const before = await layoutOf(page, '#default-stack [data-default-tool]')
    const tileBorder = await item.locator('span').first().evaluate((el) => getComputedStyle(el).borderTopColor)
    await item.hover()
    await expect.poll(async () => (await glow(page, '#default-stack [data-default-tool]')).opacity).toBe(1)
    await expect(item).toHaveCSS('translate', /^0px -3px$/)
    await expect.poll(() => item.locator('span').first().evaluate((el) => getComputedStyle(el).borderTopColor)).not.toBe(tileBorder)
    expect(await layoutOf(page, '#default-stack [data-default-tool]')).toEqual(before)
  })

  test('static items are not tab stops, so keyboard users get no empty stops', async ({ page }) => {
    await page.goto('/')
    await expect(page.locator('#default-stack [data-default-tool]').first()).not.toHaveAttribute('tabindex', /.*/)
    await page.goto('/loadout')
    await expect(page.locator('[data-lift-tile]').first()).not.toHaveAttribute('tabindex', /.*/)
  })

  test('/loadout: hovering a stack chip lifts and glows, with no layout shift', async ({ page, isMobile }) => {
    test.skip(isMobile, 'touch screens have no hover')
    await page.goto('/loadout')
    const chip = page.locator('[data-lift-tile]').first()
    await scrollToRest(chip)
    const before = await layoutOf(page, '[data-lift-tile]')
    await chip.hover()
    await expect.poll(async () => (await glow(page, '[data-lift-tile]')).opacity).toBe(1)
    await expect(chip).toHaveCSS('translate', /^0px -3px$/)
    expect(await layoutOf(page, '[data-lift-tile]')).toEqual(before)
  })

  test('/loadout: a chip hovered near its lower edge stays up, instead of bobbing', async ({ page, isMobile }) => {
    test.skip(isMobile, 'touch screens have no hover')
    await page.goto('/loadout')
    const chip = page.locator('[data-lift-tile]').first()
    await scrollToRest(chip)
    // The card around the chips lifts too: measure the chip with the card already up.
    await chip.hover()
    await expect(chip).toHaveCSS('translate', /^0px -3px$/)
    const up = (await chip.boundingBox())!
    const [x, bottom] = [up.x + up.width / 2, up.y + up.height + 3]
    for (const fromBottom of [1, 2, 4]) {
      await page.mouse.move(x, up.y + up.height / 2)
      await page.mouse.move(x, bottom - fromBottom)
      const seen = await chip.evaluate(async (el) => {
        const values = new Set<string>()
        await new Promise((resolve) => setTimeout(resolve, 400))
        for (const end = performance.now() + 600; performance.now() < end; ) {
          await new Promise(requestAnimationFrame)
          values.add(getComputedStyle(el).translate)
        }
        return [...values]
      })
      expect(seen, `${fromBottom}px above its resting lower edge`).toEqual(['0px -3px'])
    }
  })

  test.describe('reduced motion', () => {
    test.use({ contextOptions: { reducedMotion: 'reduce' } })
    test('the item does not move, and its content stays', async ({ page, isMobile }) => {
      test.skip(isMobile, 'touch screens have no hover')
      await page.goto('/')
      const item = page.locator('#default-stack [data-default-tool]').first()
      await item.scrollIntoViewIfNeeded()
      await item.hover()
      await expect(item).toHaveCSS('translate', /^(none|0px)( 0px)?$/)
      await expect(item).toContainText(/\w/)
    })
  })
})

test.describe('the dev setup picker lists everything behind a pick', () => {
  const setup = (page: Page) => page.locator('#my-setup')
  const tab = (page: Page, name: string) => setup(page).getByRole('tab', { name, exact: true })

  async function open(page: Page) {
    await page.goto('/preview/sidebar')
    await setup(page).scrollIntoViewIfNeeded()
    await expect(setup(page).getByRole('tab', { selected: true })).toHaveAttribute('tabindex', '0')
  }

  /** Picks a chip, again if the click came before the page was live (the server's HTML looks the same). */
  async function pick(page: Page, name: string) {
    await expect(async () => {
      await tab(page, name).click()
      await expect(tab(page, name)).toHaveAttribute('aria-selected', 'true', { timeout: 500 })
    }).toPass()
  }

  test('Monitor lists every piece of hardware in the setup', async ({ page }) => {
    await open(page)
    await pick(page, 'Monitor')
    const lists = setup(page).locator('[data-setup-lists]')
    await expect(lists).toBeVisible()
    const expected = loadout.flatMap((g) => g.items.map((i) => i.name))
    expect(expected.length).toBeGreaterThanOrEqual(9)
    await expect(lists.locator('[data-setup-item]')).toHaveText(expected)
  })

  test('Claude Code lists every agent and AI tool', async ({ page }) => {
    await open(page)
    await pick(page, 'Claude Code')
    const lists = setup(page).locator('[data-setup-lists]')
    await expect(lists).toBeVisible()
    const shown = await lists.locator('[data-setup-item]').allTextContents()
    for (const name of [...ai_agents, ...ai_tools].map((i) => i.name)) {
      expect(shown.some((t) => t.startsWith(name)), `${name} is listed`).toBe(true)
    }
    // The agent tooling from My dev setup too.
    for (const name of ['no-mistakes', 'gh-axi', 'chrome-devtools-axi']) {
      expect(shown.some((t) => t.startsWith(name)), `${name} is listed`).toBe(true)
    }
  })

  test('a pick with no longer list shows none, and picking never moves the page sideways', async ({ page }) => {
    await open(page)
    await pick(page, 'Monitor')
    await pick(page, 'tmux')
    await expect(setup(page).locator('[data-setup-lists]')).toHaveCount(0)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(await page.evaluate(() => window.innerWidth))
  })

  test('hovering and focusing a setup chip lifts it and glows, with no layout shift', async ({ page, isMobile }) => {
    test.skip(isMobile, 'touch screens have no hover')
    await open(page)
    const chip = tab(page, 'tmux')
    // The picker rises in on its scroll reveal just after open() scrolls to it: hover once it is in place.
    await scrollToRest(chip)
    const before = await chip.boundingBox()
    await chip.hover()
    await expect.poll(async () => Number(await chip.evaluate((el) => getComputedStyle(el, '::after').opacity))).toBeGreaterThan(0.5)
    await expect(chip).toHaveCSS('translate', /^0px -[\d.]+px$/)
    // The box in the layout (its offset, not its lifted paint) is unchanged.
    expect(await chip.evaluate((el) => (el as HTMLElement).offsetHeight)).toBe(Math.round(before!.height))
  })
})
