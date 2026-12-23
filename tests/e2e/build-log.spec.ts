import { test, expect, type Locator, type Page } from '@playwright/test'
import { APP_JS } from './app-js'

/**
 * The /builds log, against the recorded GitHub fixture (BUILD_LOG_FIXTURE=1 in
 * playwright.config.ts), so these never depend on live activity. Its list of
 * entries (components/log/LogList.tsx, live since 2026-12-22) and the ways
 * to it; the page around the list is in build-log-page.spec.ts.
 */

test.use({ contextOptions: { reducedMotion: 'reduce' } })

const feed = (page: Page) => page.locator('#activity')
const entries = (page: Page) => feed(page).locator('li[data-entry]')
const buildChips = (page: Page) => feed(page).getByRole('group', { name: /^Filter by build/ }).locator('[data-build-chip]')
const chip = (page: Page, slug: string) => feed(page).locator(`[data-build-chip="${slug}"]`)
const kindChips = (page: Page) => feed(page).getByRole('group', { name: 'Filter by kind' }).getByRole('button')
const kindChip = (page: Page, name: string) => kindChips(page).filter({ hasText: name })
const more = (page: Page) => feed(page).getByRole('button', { name: /^Show more/ })
const shownBuilds = (page: Page) => entries(page).evaluateAll((els) => [...new Set(els.map((el) => el.getAttribute('data-build')))])
/** How many entries a chip says it has. */
const countOn = async (button: Locator) => Number(/(\d+)\s*(entry|entries)$/.exec((await button.textContent())!.trim())![1])

/**
 * Click a filter chip, retrying a click that lands before hydration. The inner
 * wait is generous because a busy CI runner can take seconds per step (a 500ms
 * wait failed at random on WebKit).
 */
async function pick(button: Locator) {
  await expect(async () => {
    if ((await button.getAttribute('aria-pressed')) !== 'true') await button.click()
    await expect(button).toHaveAttribute('aria-pressed', 'true', { timeout: 3000 })
  }).toPass({ timeout: 20_000 })
}

/** Shows every entry the filter leaves. */
async function showAll(page: Page) {
  for (let i = 0; i < 30 && (await more(page).count()); i++) {
    const before = await entries(page).count()
    await more(page).click()
    await expect.poll(() => entries(page).count()).toBeGreaterThan(before)
  }
  await expect(more(page)).toHaveCount(0)
}

/** Holds back the app's JavaScript, as on a slow phone; the function it returns lets it through. */
async function holdScripts(page: Page) {
  let release = () => {}
  const held = new Promise<void>((resolve) => (release = resolve))
  await page.route(APP_JS, async (route) => {
    await held
    await route.continue()
  })
  return () => release()
}

test('the build log lists six entries, newest first, and Show more adds ten at a time', { tag: ['@smoke', '@cross-browser'] }, async ({ page }) => {
  await page.goto('/builds')
  await expect(page.getByRole('heading', { level: 1, name: 'The build log' })).toBeVisible()
  await expect(feed(page).getByRole('heading', { level: 2, name: 'Latest activity' })).toBeVisible()
  await expect(entries(page)).toHaveCount(6)
  await expect(async () => {
    if ((await entries(page).count()) === 6) await more(page).click()
    await expect(entries(page)).toHaveCount(16, { timeout: 2000 })
  }).toPass()
  await showAll(page)
  // The rest really are the rest: as many as the "All" chip says.
  await expect(entries(page)).toHaveCount(await countOn(kindChips(page).first()))
  const days = await entries(page).evaluateAll((els) => els.map((el) => el.getAttribute('data-day')!))
  expect([...days].sort().reverse()).toEqual(days)
})

// Owner, 2026-12-23: the rows "indented slightly", the title and its bullets "one column", and "Show
// more should be centered".
for (const width of [390, 768, 1440]) {
  test(`at ${width}px a row is indented, its lines sit under its title, and Show more is centered`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/builds')
    const row = entries(page).filter({ has: page.locator('[data-entry-more]') }).first()
    const list = (await feed(page).getByRole('list', { name: 'Build log entries' }).boundingBox())!
    const icon = (await row.locator('img').boundingBox())!
    expect(icon.x - list.x).toBeGreaterThanOrEqual(8)
    const title = (await row.locator('[data-entry-title]').boundingBox())!
    const line = (await row.locator('[data-entry-more]').first().boundingBox())!
    expect(line.y).toBeGreaterThanOrEqual(title.y + title.height)
    // The same column: a line with a dot starts a dot's width in.
    expect(line.x - title.x).toBeGreaterThanOrEqual(0)
    expect(line.x - title.x).toBeLessThanOrEqual(13)
    const date = (await row.locator('time').boundingBox())!
    if (width >= 640) expect(date.x).toBeGreaterThanOrEqual(title.x + title.width)
    expect(list.x + list.width - (date.x + date.width)).toBeGreaterThanOrEqual(8)
    const button = (await more(page).boundingBox())!
    expect(Math.abs(button.x + button.width / 2 - (list.x + list.width / 2))).toBeLessThan(1)
  })
}

test('it names no unlisted project, bot sync or upkeep commit, and shows a highlight and a release', async ({ page }) => {
  await page.goto('/builds')
  // Hydrated once a chip answers; then back to everything, opened to the end.
  await pick(chip(page, 'solara'))
  await pick(kindChips(page).first())
  await showAll(page)
  await expect(feed(page)).toContainText('TL;DW 1.0 is packaged for the Chrome Web Store')
  await expect(entries(page).filter({ hasText: 'Shipped v0.8.0' }).first()).toBeAttached()
  await expect(feed(page)).not.toContainText('sync portfolios from upstream')
  await expect(feed(page)).not.toContainText('HANDOFF')
  expect(await page.locator('main').innerText()).not.toContain('\u2014')
  // The projects taken off the waitlist (2026-11-26) are followed for the totals only: no
  // filter chip, no entry and no link names one.
  for (const [slug, name] of [['strollz', 'Strollz'], ['vibelog', 'VibeLog'], ['fitflow7', 'FitFlow 7']]) {
    await expect(page.locator(`a[href$="#${slug}"], [data-build="${slug}"], [data-build-chip="${slug}"]`)).toHaveCount(0)
    await expect(page.locator('body')).not.toContainText(name)
  }
})

test('an entry shows its build with its icon and opens that build, and a release says so with a badge', async ({ page }) => {
  await page.goto('/builds?build=openping')
  await expect(chip(page, 'openping')).toHaveAttribute('aria-pressed', 'true', { timeout: 15_000 })
  await expect(entries(page).filter({ hasNotText: /Shipped v\d/ }).first().getByText('Release', { exact: true })).toHaveCount(0)
  await pick(chip(page, 'scribe'))
  const first = entries(page).first()
  await expect(first).toContainText('Shipped v0.8.0')
  await expect(first.locator('img')).toHaveCount(1)
  await expect(first.getByText('Release', { exact: true })).toBeVisible()
  await first.getByRole('link').click()
  await expect(page).toHaveURL(/\/builds\/scribe$/)
})

test('a build chip narrows the list and lives in the URL; a second click clears it', { tag: ['@smoke', '@cross-browser'] }, async ({ page }) => {
  await page.goto('/builds')
  await pick(chip(page, 'openping'))
  await expect(page).toHaveURL(/\/builds\?build=openping$/)
  expect(await shownBuilds(page)).toEqual(['openping'])
  await expect(feed(page).locator('[data-log-count]')).toHaveText(new RegExp(`^${await countOn(chip(page, 'openping'))} (entry|entries) found$`))
  await chip(page, 'openping').click()
  await expect(page).toHaveURL(/\/builds$/)
  await expect(chip(page, 'openping')).toHaveAttribute('aria-pressed', 'false')
  await expect(kindChips(page).first()).toHaveAttribute('aria-pressed', 'true')
  await expect(entries(page)).toHaveCount(6)
})

test('a chip clicked before Next syncs the URL still filters the list', { tag: '@cross-browser' }, async ({ page }) => {
  // Next patches history.replaceState when its router mounts, and a click that lands before
  // then (the old flake) changes the URL without useSearchParams ever hearing of it. Ignoring
  // Next's patch from the first script on makes that race certain instead of rare.
  await page.addInitScript(() => {
    Object.defineProperty(window.history, 'replaceState', {
      configurable: true,
      get: () => History.prototype.replaceState,
      set: () => {},
    })
  })
  await page.goto('/builds')
  await pick(chip(page, 'openping'))
  await expect(page).toHaveURL(/\/builds\?build=openping$/)
  expect(await shownBuilds(page)).toEqual(['openping'])
  await chip(page, 'openping').click()
  await expect(page).toHaveURL(/\/builds$/)
  await expect(chip(page, 'openping')).toHaveAttribute('aria-pressed', 'false')
})

test('Show more after a filter keeps what it opened', async ({ page }) => {
  // The filter is told twice (at once, then by Next's own sync): only a new one starts the list over.
  await page.goto('/builds')
  await pick(kindChip(page, 'Chrome extensions'))
  await more(page).click()
  const opened = await entries(page).count()
  expect(opened).toBeGreaterThan(6)
  await page.waitForTimeout(500)
  await expect(entries(page)).toHaveCount(opened)
})

test('the kind filter narrows the list and its build chips, and lives in the URL', async ({ page }) => {
  await page.goto('/builds')
  // Each kind chip counts its entries; the counts add up to All's.
  const counts = await Promise.all((await kindChips(page).all()).map(countOn))
  expect(counts.slice(1).reduce((a, b) => a + b, 0)).toBe(counts[0])

  await pick(kindChip(page, 'Chrome extensions'))
  await expect(page).toHaveURL(/\/builds\?kind=extensions$/)
  const builds = await shownBuilds(page)
  expect(builds.length).toBeGreaterThan(0)
  expect(builds.every((b) => ['tldw', 'tubevault', 'voicedock'].includes(b!))).toBe(true)
  // Only that kind's builds are offered, each with its icon and its count of entries.
  expect(await buildChips(page).evaluateAll((els) => els.map((el) => el.getAttribute('data-build-chip')))).toEqual(['tldw', 'tubevault', 'voicedock'])
  expect((await buildChips(page).allTextContents()).every((t) => /\d+\s*(entry|entries)$/.test(t.trim()))).toBe(true)
  expect(await buildChips(page).evaluateAll((els) => els.every((el) => !!el.querySelector('img')))).toBe(true)

  // A build within the kind narrows further; unpicking it goes back to the kind.
  await pick(chip(page, 'tubevault'))
  await expect(page).toHaveURL(/\/builds\?kind=extensions&build=tubevault$/)
  await chip(page, 'tubevault').click()
  await expect(page).toHaveURL(/\/builds\?kind=extensions$/)
})

test('the search matches as you type, says when nothing does, and clears', { tag: '@cross-browser' }, async ({ page }) => {
  await page.goto('/builds')
  const search = feed(page).getByRole('searchbox', { name: 'Search the build log' })
  // Typed again until React has hydrated the field: a fill before that is lost.
  await expect(async () => {
    await search.fill('')
    await search.fill('shipped')
    await expect(feed(page).locator('[data-log-count]')).toContainText('found', { timeout: 1000 })
  }).toPass()
  for (const text of await entries(page).allInnerTexts()) expect(text.toLowerCase()).toContain('shipped')
  await search.fill('zzqx nothing like this')
  await expect(feed(page).locator('[data-log-empty]')).toBeVisible()
  await feed(page).getByRole('button', { name: 'Show everything' }).click()
  await expect(search).toHaveValue('')
  await expect(entries(page)).toHaveCount(6)
})

for (const link of ['/builds?build=tubevault#activity', '/builds?build=tubevault']) {
  test(`a filtered link opens the list already filtered: ${link}`, { tag: ['@smoke', '@cross-browser'] }, async ({ page }) => {
    await page.goto(link)
    await expect(chip(page, 'tubevault')).toHaveAttribute('aria-pressed', 'true', { timeout: 15_000 })
    await expect(entries(page).first()).toContainText('Shipped v0.3.80')
    expect(await shownBuilds(page)).toEqual(['tubevault'])
    if (link.endsWith('#activity')) await expect(feed(page).getByRole('heading', { level: 2 })).toBeInViewport()
  })
}

test('before the page is interactive, a filtered link shows no unfiltered list', { tag: '@cross-browser' }, async ({ page }) => {
  const release = await holdScripts(page)
  await page.goto('/builds?build=tubevault', { waitUntil: 'commit' })
  // The prerendered list holds every build; none of the other builds may show.
  await expect(feed(page).locator('[data-log-more]')).toBeAttached()
  const others = feed(page).locator('li[data-entry]:not([data-build="tubevault"])')
  expect(await others.count()).toBeGreaterThan(0)
  expect(await others.evaluateAll((els) => els.filter((el) => el.checkVisibility({ visibilityProperty: true })).length)).toBe(0)

  release()
  await expect(chip(page, 'tubevault')).toHaveAttribute('aria-pressed', 'true', { timeout: 15_000 })
  await expect(entries(page).first()).toBeVisible()
  await expect(others).toHaveCount(0)
})

test('the list is in the HTML, visible before any JavaScript, and hydrated in place', async ({ page }) => {
  const release = await holdScripts(page)
  await page.goto('/builds#activity', { waitUntil: 'commit' })
  const first = entries(page).first()
  await expect(first).toBeAttached()
  // Readable straight from the HTML: no entry waits for a script to fade it in.
  expect(await first.evaluate((el) => el.checkVisibility({ opacityProperty: true, visibilityProperty: true }))).toBe(true)
  await first.evaluate((el) => el.setAttribute('data-prerendered', ''))

  release()
  // React hydrates the prerendered entries rather than replacing them: the
  // first entry React owns is still the one the HTML had (a feed rendered again
  // on the client blanked it and faded every month back in).
  const owned = () =>
    page.evaluate(() => {
      const el = document.querySelector('#activity li[data-entry]')
      return el && Object.keys(el).some((key) => key.startsWith('__reactFiber')) ? el.hasAttribute('data-prerendered') : null
    })
  await expect.poll(owned, { timeout: 15_000 }).not.toBeNull()
  expect(await owned()).toBe(true)
})

test("a build page shows its whole build log by month, in the homepage strip's rows", async ({ page }) => {
  await page.goto('/builds/tubevault')
  const section = page.getByRole('region', { name: 'Build log' })
  await expect(section).toBeVisible()
  // All of the build's entries (owner, 2026-11-08): the fixture's seven for TubeVault, newest first.
  const entries = section.locator('[data-kind]')
  await expect(entries).toHaveCount(7)
  await expect(entries.first()).toContainText('Shipped v0.3.80')
  await expect(entries.first()).toContainText('Cross-platform native-host setup (macOS/Linux), no hardcoded user')
  const days = await entries.locator('time').evaluateAll((els) => els.map((el) => el.getAttribute('datetime')!))
  expect([...days].sort().reverse()).toEqual(days)
  // Each row opens its entry on GitHub (the whole row is the link).
  await expect(entries.first()).toHaveAttribute('href', /^https:\/\/github\.com\/n8watkins\/tube-vault\//)
  // By month: the two newest open, the rest under "Earlier".
  const months = section.getByRole('heading', { level: 3 })
  expect(await months.count()).toBeGreaterThan(0)
  const earlier = section.locator('details')
  if (await earlier.count()) {
    await expect(earlier.locator('[data-kind]').first()).toBeHidden()
    await earlier.locator('summary').click()
    await expect(earlier.locator('[data-kind]').first()).toBeVisible()
  }
  await section.getByRole('link', { name: 'See the log for every build' }).click()
  await expect(page).toHaveURL(/\/builds#activity$/)
})

test.describe('navigation to the build log', () => {
  test("desktop: the Lab menu's first item scrolls to the build log, and the top bar has no Log link of its own", { tag: '@cross-browser' }, async ({ page, isMobile }) => {
    test.skip(isMobile, 'the desktop navbar is hidden on phones')
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto('/loadout')
    const primary = page.getByRole('navigation', { name: 'Primary' })
    await expect(primary.getByRole('link', { name: 'Log', exact: true })).toHaveCount(0)
    await primary.getByRole('link', { name: 'Lab' }).hover()
    const menu = primary.getByRole('link', { name: /Build log/ })
    // First in the menu, before the Lab's other parts.
    // The menu's items are a label over a description.
    await expect(primary.locator('a:has(> span + span)').first()).toHaveAttribute('href', '/#build-log')
    await menu.click()
    await expect(page).toHaveURL(/\/#build-log$/)
    await expect(page.locator('#build-log')).toBeInViewport()

    // Already on the homepage: it scrolls there from anywhere on the page.
    await page.locator('#get-in-touch').scrollIntoViewIfNeeded()
    await primary.getByRole('link', { name: 'Lab' }).hover()
    await menu.click()
    await expect(page.locator('#build-log')).toBeInViewport()
    await expect(page).toHaveURL(/\/#build-log$/)
  })

  test('desktop: with the build log missing from the homepage, the menu item opens the full log', async ({ page, isMobile }) => {
    test.skip(isMobile, 'the desktop navbar is hidden on phones')
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto('/')
    // Hydrated (the sidebar's script is running), so the menu's own handler takes the click.
    await expect(page.getByTestId('home-sidebar')).toHaveAttribute('data-ready', '', { timeout: 20_000 })
    // As when GitHub can't be read: the strip is left out of the page.
    await page.locator('#build-log').evaluate((el) => el.remove())
    const primary = page.getByRole('navigation', { name: 'Primary' })
    await primary.getByRole('link', { name: 'Lab' }).hover()
    await primary.getByRole('link', { name: /Build log/ }).click()
    await expect(page).toHaveURL(/\/builds$/)
    await expect(page.getByRole('heading', { level: 1, name: 'The build log' })).toBeVisible()
  })

  test('the footer sitemap links to it', async ({ page }) => {
    await page.goto('/loadout')
    const sitemap = page.getByRole('navigation', { name: 'Sitemap' })
    await sitemap.scrollIntoViewIfNeeded()
    await sitemap.getByRole('link', { name: 'Full build log' }).click()
    await expect(page).toHaveURL(/\/builds$/)
    await expect(page.getByRole('heading', { level: 1, name: 'The build log' })).toBeVisible()
  })

  test.describe('mobile menu', () => {
    test.use({ viewport: { width: 390, height: 844 }, hasTouch: true })

    test("the Build log link, the Lab menu's first, reaches the build log", { tag: ['@cross-browser', '@smoke'] }, async ({ page }) => {
      await page.goto('/loadout')
      const button = page.getByRole('button', { name: 'Menu' })
      await expect(async () => {
        if ((await button.getAttribute('aria-expanded')) !== 'true') await button.click()
        await expect(button).toHaveAttribute('aria-expanded', 'true', { timeout: 500 })
      }).toPass()
      const menu = page.locator('#mobile-menu')
      await expect(menu.getByRole('link').first()).toHaveText('Build log')
      await menu.getByRole('link', { name: 'Build log', exact: true }).click()
      await expect(page).toHaveURL(/\/#build-log$/)
      await expect(page.locator('#build-log')).toBeInViewport()
    })
  })
})

test('the entries and chips are big enough to tap (WCAG 2.5.8: at least 24px), and no entries overlap', { tag: '@cross-browser' }, async ({ page }) => {
  // An entry's title link was 19px tall in the feed before this one, and
  // Lighthouse's target-size audit failed /builds on it.
  await page.goto('/builds')
  await expect(entries(page)).toHaveCount(6)
  const boxes = (selector: string) =>
    feed(page)
      .locator(selector)
      .filter({ visible: true })
      .evaluateAll((els) => els.map((el) => { const r = el.getBoundingClientRect(); return { text: el.textContent?.trim().slice(0, 40), top: r.top, bottom: r.bottom, height: r.height } }))
  const links = await boxes('li[data-entry] a')
  expect(links).toHaveLength(6)
  for (const target of [...links, ...(await boxes('button'))]) expect(target.height, `"${target.text}" height`).toBeGreaterThanOrEqual(24)
  for (let i = 1; i < links.length; i++) {
    expect(links[i].top, `"${links[i].text}" overlaps "${links[i - 1].text}"`).toBeGreaterThanOrEqual(links[i - 1].bottom - 0.5)
  }
})
