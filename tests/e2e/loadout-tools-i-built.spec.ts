import { test, expect } from '@playwright/test'
import { asWindows } from './platform'

/**
 * /loadout's "Apps and tools I've built" ("Tools I've built" until 2026-12-02;
 * the owner's calls, 2026-11-01): Scribe, out of the homepage Lab's "My tools",
 * leads its desktop apps as the Lab's own full-bleed row, with Pulse and
 * Traybay under it, then the dev tools' cards. OpenPing went the other way, into the
 * Lab's Featured builds. The row's own behaviour (download, gallery, Full story)
 * is covered in lab.spec.ts, the cards in loadout-dev-tools.spec.ts.
 */

test.use({ contextOptions: { reducedMotion: 'reduce' } })

test("/loadout has Apps and tools I've built: Scribe as a Lab row, Pulse and Traybay, then the dev tools, after the stacks", async ({ page }) => {
  // On Windows, so Scribe's row leads with the Windows download in every browser project (WebKit's
  // own OS is a Mac's: there it passed only when the check beat hydration, 2026-11-20).
  await page.addInitScript(asWindows)
  await page.goto('/loadout')
  const part = page.getByRole('region', { name: "Apps and tools I've built" })
  await expect(part.getByRole('heading', { level: 2 })).toHaveText("Apps and tools I've built")
  await expect(part).toContainText('~/loadout/built')
  await expect(part).toContainText('Desktop apps and dev tools I made for myself and use every day. All open source and MIT-licensed.')
  const apps = part.getByRole('group', { name: "Desktop apps I've built" })
  await expect(apps.locator('[data-desktop-build]')).toHaveCount(2)
  expect(await apps.locator('[data-desktop-build]').evaluateAll((els) => els.map((el) => el.getAttribute('data-desktop-build')))).toEqual([
    'pulse',
    'traybay',
  ])
  const scribe = part.getByRole('article', { name: 'Scribe' })
  await expect(scribe.getByRole('link', { name: 'Download for Windows' })).toHaveAttribute('href', '/download/scribe')
  // OpenPing is not here: it is a featured build in the homepage Lab.
  await expect(page.getByRole('article', { name: 'OpenPing' })).toHaveCount(0)
  // One part, not two: no separate "My daily drivers" or "Tools I built".
  const order = await page.locator('main h2').allTextContents()
  expect(order).not.toContain('My daily drivers')
  expect(order).not.toContain('Tools I built')
  // The owner's order (2026-12-13): the AI kit, the stacks, what I've built, then the dev setup as the round-off.
  expect(order.slice(order.indexOf('How I work with AI'), order.indexOf('Tools I use') + 1)).toEqual([
    'How I work with AI',
    'Inside the apps I build',
    'Stacks I build with',
    "Apps and tools I've built",
    'My dev setup',
    'Tools I use',
  ])
  // People I follow moved to the homepage.
  await expect(page.getByRole('region', { name: 'People I follow' })).toHaveCount(0)
  await expect(page.locator('#people, #kun-chen')).toHaveCount(0)
})

for (const width of [1440, 810, 390]) {
  test(`at ${width}px Scribe's row lines up with the page's column, and its wash reaches the page edge`, { tag: width === 390 ? '@cross-browser' : [] }, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/loadout')
    const part = page.locator('#tools-i-built')
    await part.scrollIntoViewIfNeeded()
    const [heading, title, wash, card, app, next] = await Promise.all([
      // A part's heading starts with its icon (2026-11-02).
      part.locator('[data-part-icon]').boundingBox(),
      part.getByRole('heading', { level: 3, name: 'Scribe' }).boundingBox(),
      part.getByRole('article', { name: 'Scribe' }).boundingBox(),
      part.getByRole('article', { name: 'pass-env' }).boundingBox(),
      part.locator('[data-desktop-build="pulse"]').boundingBox(),
      page.locator('#tools-i-use [data-part-icon]').boundingBox(),
    ])
    // The row's text and the cards start with the part's heading and the next
    // part's (the Scribe icon sits left of its title, so the title starts further in).
    expect(Math.abs(heading!.x - next!.x)).toBeLessThan(1)
    expect(Math.abs(heading!.x - card!.x)).toBeLessThan(1)
    expect(Math.abs(heading!.x - app!.x)).toBeLessThan(1)
    expect(title!.x).toBeGreaterThan(heading!.x)
    // The cards come after the row, under it: Pulse's, then the dev tools'.
    expect(app!.y).toBeGreaterThan(wash!.y + wash!.height - 1)
    expect(card!.y).toBeGreaterThan(app!.y + app!.height - 1)
    // Full-bleed: the row's colour wash spans the page (the page's width, its
    // scrollbar gutter aside), without sideways scrolling.
    const main = (await page.locator('main').boundingBox())!
    expect(wash!.x).toBe(main.x)
    expect(Math.abs(wash!.width - main.width)).toBeLessThan(1)
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0)
  })
}

test("Apps and tools I've built is two groups, its tool cards the size and style of Tools I use's", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/loadout')
  const part = page.getByRole('region', { name: "Apps and tools I've built" })
  // 2026-12-02: the desktop apps (Scribe's row leads them), then the dev tools I rely on daily;
  // "Other things I built" left with PR Post in round 5 of 2026-11-02 (its one place is The Pull
  // Request Post's card on the homepage).
  await expect(part.getByRole('heading', { level: 3 }).filter({ hasNotText: 'Scribe' })).toHaveText([
    "Desktop apps I've built",
    'Dev tools I rely on daily',
  ])
  const apps = part.getByRole('group', { name: "Desktop apps I've built" })
  await expect(apps.getByRole('article', { name: 'Scribe' })).toHaveCount(1)
  await expect(apps.getByRole('heading', { level: 4 })).toHaveText(['Pulse', 'Traybay'])
  const dev = part.getByRole('group', { name: 'Dev tools I rely on daily' })
  await expect(dev.getByRole('heading', { level: 4 })).toHaveText([/^pass-env/, /^dotfiles/, /^release-kit/, /^devguard/, /^demo-kit/])
  await expect(part.getByRole('group', { name: 'Other things I built' })).toHaveCount(0)
  // My dotfiles card holds its three tools, each linked into the repo.
  const dotfiles = dev.getByRole('article', { name: 'dotfiles' })
  await expect(dotfiles.locator('[data-tool-parts] a')).toHaveText([/^Command guard/, /^agent-lock/, /^trash/])

  // The same card as Tools I use: padding, corners, border, background and icon size.
  const look = (el: Element) => {
    const s = getComputedStyle(el)
    const icon = el.querySelector('[aria-hidden="true"]')!.getBoundingClientRect()
    return { padding: s.padding, radius: s.borderTopLeftRadius, border: s.borderTopColor, bg: s.backgroundColor, icon: [icon.width, icon.height] }
  }
  const built = await part.getByRole('article', { name: 'pass-env' }).evaluate(look)
  const used = await page.locator('#tools-i-use li#herdr').evaluate(look)
  expect(built).toEqual(used)
  // Two rows that fill (2026-12-13): pass-env and my dotfiles (two columns wide) first, the
  // three plain cards after them, each row's cards as tall as each other.
  const boxes = await dev.getByRole('article').evaluateAll((els) => els.map((el) => el.getBoundingClientRect().toJSON() as DOMRect))
  expect(boxes).toHaveLength(5)
  const [first, second, ...plain] = boxes
  expect(Math.abs(second.y - first.y)).toBeLessThan(1)
  expect(Math.abs(second.height - first.height)).toBeLessThan(1)
  for (const box of plain) {
    expect(Math.abs(box.y - plain[0].y)).toBeLessThan(1)
    expect(Math.abs(box.height - plain[0].height)).toBeLessThan(1)
  }
  expect(Math.abs(plain[0].x - first.x)).toBeLessThan(1)
  expect(Math.abs(second.x + second.width - (plain[2].x + plain[2].width))).toBeLessThan(1)
})

/**
 * No dead band inside a dev tool card (owner, 2026-12-13): pass-env's credit made its
 * row taller than the cards beside it, which left empty space inside the shorter ones.
 * Every card's content (its children and the gaps between them) fills it, give or take
 * a few pixels, on the homepage's Loadout and on /loadout, at desktop, laptop and phone.
 */
for (const path of ['/', '/loadout']) {
  for (const [width, height] of [
    [1440, 900],
    [1024, 768],
    [390, 844],
  ]) {
    test(`no empty band inside a dev tool card on ${path} at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height })
      await page.goto(path)
      const dev = page.locator('[data-built-group="dev"]')
      await expect(dev.getByRole('article')).toHaveCount(5)
      const slack = await dev.getByRole('article').evaluateAll((els) =>
        els.map((el) => {
          const box = el.getBoundingClientRect()
          const s = getComputedStyle(el)
          const inner = box.height - parseFloat(s.paddingTop) - parseFloat(s.paddingBottom) - parseFloat(s.borderTopWidth) - parseFloat(s.borderBottomWidth)
          // Its parts' heights and set margins; the buttons' row is pushed to the foot by an auto
          // margin, which is exactly the empty band this measures, so its margin is left out.
          const kids = [...el.children]
          const used = kids.reduce(
            (sum, k, i) => sum + k.getBoundingClientRect().height + (i < kids.length - 1 ? parseFloat(getComputedStyle(k).marginTop) : 0),
            0,
          )
          return { id: el.id, slack: Math.round(inner - used) }
        }),
      )
      for (const card of slack) expect(card.slack, card.id).toBeLessThanOrEqual(2)
    })
  }
}

test("old links land on Apps and tools I've built: the Lab's /#my-tools, and /loadout#daily-drivers", { tag: '@cross-browser' }, async ({ page }) => {
  await page.goto('/#my-tools')
  await expect(page).toHaveURL(/\/loadout#tools-i-built$/)
  await expect(page.getByRole('heading', { level: 2, name: "Apps and tools I've built" })).toBeInViewport()
  // "My daily drivers" was its own part for a day: its anchor still lands here.
  await page.goto('/loadout#daily-drivers')
  await expect(page.getByRole('heading', { level: 2, name: "Apps and tools I've built" })).toBeInViewport()
  // Scribe's page leads back to the desktop apps (2026-12-02).
  await page.goto('/loadout#desktop-apps')
  await expect(page.getByRole('heading', { level: 3, name: "Desktop apps I've built" })).toBeInViewport()
})

test("the navbar's Lab menu lists Featured with OpenPing in it, and no My tools", async ({ page }) => {
  await page.goto('/loadout')
  const nav = page.getByRole('navigation', { name: 'Primary' })
  await expect(nav.locator('a[href="/#featured"]').first()).toContainText('OpenPing and Solara')
  await expect(nav.locator('a[href="/#my-tools"]')).toHaveCount(0)
})

test('on the homepage the Loadout comes right after People I follow, with no Tools band of its own', async ({ page }) => {
  await page.goto('/')
  const order = await page.evaluate(() => {
    const people = document.getElementById('people')!.closest('main > *')!
    return { next: people.nextElementSibling?.querySelector('#loadout') !== null }
  })
  expect(order.next, 'the band after People I follow holds the Loadout').toBe(true)
  // The tools are inside the Loadout section, not a section beside it.
  await expect(page.locator('#loadout #tools-i-built')).toHaveCount(1)
})

/**
 * Round 8 of 2026-11-09 (owner): on the homepage, Apps and tools I've built is headed
 * by its hammer, hammering (CSS only, still under reduced motion), with no
 * "Built by me" eyebrow, no accent bar and no rule after its group's heading.
 */
for (const reducedMotion of ['no-preference', 'reduce'] as const) {
  test(`the homepage's Apps and tools I've built: a hammering hammer, no badge, bar or rule (${reducedMotion})`, async ({ browser }) => {
    const context = await browser.newContext({ reducedMotion })
    const page = await context.newPage()
    await page.goto('/')
    const built = page.locator('#tools-i-built')
    await built.scrollIntoViewIfNeeded()
    await expect(built).not.toContainText('Built by me')
    // No accent bar beside the heading (it was a left border), and no rule after its groups' headings.
    const heading = built.getByRole('heading', { level: 3, name: "Apps and tools I've built" })
    expect(await heading.evaluate((h) => getComputedStyle(h.closest('div')!.parentElement!).borderLeftWidth)).toBe('0px')
    await expect(built.locator('[data-built-group] h4 span')).toHaveCount(0)
    // The hammer starts once its own heading is in view (the part is taller than the screen).
    await heading.scrollIntoViewIfNeeded()
    const head = built.locator('.part-icon-hammer .hammer-head')
    await expect(built.locator('.part-icon-hammer')).toBeVisible()
    if (reducedMotion === 'reduce') {
      expect(await head.evaluate((g) => getComputedStyle(g).animationName)).toBe('none')
    } else {
      await expect.poll(() => head.evaluate((g) => getComputedStyle(g).animationName)).toBe('part-hammer')
      // It really swings: the head's rotation changes over a whole 2.4s cycle (it rests for
      // about half of each, so a shorter look can land in the rest).
      const angles = new Set<string>()
      for (let i = 0; i < 22; i++) {
        angles.add(await head.evaluate((g) => getComputedStyle(g).transform))
        await page.waitForTimeout(120)
      }
      expect(angles.size).toBeGreaterThan(1)
    }
    // /loadout's part head and both side rails use the same hammer.
    await page.goto('/loadout')
    await expect(page.locator('#tools-i-built-title').locator('xpath=ancestor::div[2]').locator('.part-icon-hammer')).toHaveCount(1)
    await context.close()
  })
}
