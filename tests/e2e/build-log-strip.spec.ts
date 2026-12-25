import { test, expect, type Page } from '@playwright/test'

/**
 * The homepage's compact build log (#build-log), right under "What I'm working
 * on" (2026-11-08): the month's updates a page of three at a time, with the
 * staggered fade and the countdown bar (restored in round 9 of 2026-11-09 from
 * the 2026-11-02 version, #121), the build log card beside them (the
 * portfolio's, shared; its own behaviour is in build-log-card.spec.ts) and a
 * link to /builds (the release-kit ad moved there on 2026-12-12). Against the recorded GitHub
 * fixture (BUILD_LOG_FIXTURE=1), whose capture time is the strip's "now", so
 * these don't drift as the months pass.
 *
 * Reduced motion by default (nothing moves by itself); the card's own motion
 * tests ask for it.
 */

test.use({ contextOptions: { reducedMotion: 'reduce' } })

const strip = (page: Page) => page.locator('#build-log')
/** The paged updates and their controls (BuildLogPages), named for the month: "Latest this month". */
const list = (page: Page) => strip(page).getByRole('group', { name: /^Latest/ })
/** The rows showing (the other pages' are aria-hidden, so out of the role tree). */
const rows = (page: Page) => list(page).getByRole('listitem')
/** Every row of the month, shown or not (not the newest again, filling the last page). */
const allRows = (page: Page) => list(page).locator('li[data-row]:not([data-wrap])')
const position = (page: Page) => list(page).locator('[data-position]')
const live = (page: Page) => list(page).locator('[aria-live="polite"]')
const shownRows = (page: Page) => list(page).locator('li[data-shown]').evaluateAll((els) => els.map((el) => el.getAttribute('data-row')))
/** How long a hold is checked for: past a whole turn (4s), with margin. */
const HOLD_MS = 7000
/** Three rows a page, every page full: the last wraps round to the newest rows. */
function paging(count: number) {
  const per = 3
  const pages = Math.ceil(count / per)
  /** The rows (`data-row`) on page `k`, from 0. */
  const rowsOn = (k: number) => Array.from({ length: per }, (_, i) => (k * per + i) % count)
  /** The position text on page `n`, from 1. */
  const at = (n: number) => `${n} / ${pages}`
  return { per, pages, rowsOn, at }
}
const asText = (rows: number[]) => rows.map(String)
/** The build log card (components/build-log/, shared with the portfolio; its own spec is build-log-card.spec.ts). */
const card = (page: Page) => strip(page).locator('[data-build-log]')

test("sits right under What I'm working on, above the Lab, in the server-rendered HTML", async ({ page, request }) => {
  const html = await (await request.get('/')).text()
  const at = (id: string) => html.indexOf(`id="${id}"`)
  expect(at('build-log')).toBeGreaterThan(at('now'))
  for (const later of ['lab', 'featured', 'extensions', 'upcoming']) expect(at('build-log')).toBeLessThan(at(later))

  await page.goto('/')
  await strip(page).scrollIntoViewIfNeeded()
  // Headed like a Lab part, with its coloured bar and animated scroll icon (2026-11-08).
  // "Build log" is the heading, with no eyebrow; the month is named once, on the card (round 4 of 2026-11-08).
  await expect(strip(page).getByRole('heading', { level: 3 })).toHaveText('Build log')
  await expect(strip(page).locator('.part-icon-scroll')).toBeVisible()
  await expect(strip(page)).not.toContainText('pulled from GitHub')
  await expect(strip(page)).toHaveAccessibleName('Build log')
  await expect(strip(page).locator('[data-month-line]')).toHaveCount(0)
  await expect(strip(page)).not.toContainText('Shipped this month')
  await expect(strip(page).locator('[data-month]')).toHaveText('October 2026')
  await expect(strip(page)).not.toContainText('every project')
  await expect(strip(page)).toHaveClass(/lab-accent-buildlog/)
  expect(await page.locator('main').innerText()).not.toContain('—')
})

test('the heading icon keeps writing its lines, softly, and holds still under reduced motion', async ({ browser }) => {
  for (const reducedMotion of ['no-preference', 'reduce'] as const) {
    const context = await browser.newContext({ reducedMotion })
    const page = await context.newPage()
    await page.goto('/')
    const icon = strip(page).locator('.part-icon-scroll')
    await icon.scrollIntoViewIfNeeded()
    await expect(strip(page).locator('.reveal[data-revealed]').first()).toBeAttached()
    // The lines' loop (owner, 2026-11-09): CSS only, on both lines, after the scroll has unrolled.
    const loops = () =>
      icon.locator('.scroll-line').evaluateAll((lines) =>
        lines.map((line) => getComputedStyle(line).animationName.split(', ').includes('part-scroll-rewrite')),
      )
    if (reducedMotion === 'reduce') expect(await loops()).toEqual([false, false])
    else await expect.poll(loops).toEqual([true, true])
    await context.close()
  }
})

test("shows three of the month's updates at a time, newest first, each with a line of what's in it", async ({ page }) => {
  await page.goto('/')
  await strip(page).scrollIntoViewIfNeeded()
  await expect(strip(page).getByText("Some of the latest changes I've made")).toBeVisible()
  await expect(list(page)).toHaveAccessibleName('Latest this month')
  await expect(rows(page)).toHaveCount(3)
  const dates = await rows(page).locator('time').evaluateAll((els) => els.map((el) => el.getAttribute('datetime')!))
  expect(dates).toEqual([...dates].sort().reverse())
  expect(dates.every((d) => d.startsWith('2026-10'))).toBe(true)
  // One icon frame for every row; a release says so with a badge (round 4 of 2026-11-08).
  const frames = await rows(page).locator('img').evaluateAll((imgs) => imgs.map((i) => getComputedStyle(i).boxShadow))
  expect(new Set(frames).size).toBe(1)
  // A release's note shows under its title, on one line.
  const note = rows(page).filter({ hasText: /Shipped v1\.1\.1/ }).locator('p').last()
  await expect(note).toContainText('The portrait fades in with the hero')
  await expect(note).toHaveCSS('-webkit-line-clamp', '1')
  // Every entry is two lines under its name, note or not, so all three are the same height (owner, 2026-11-09).
  const heights = await rows(page).evaluateAll((items) => items.map((li) => Math.round(li.getBoundingClientRect().height)))
  expect(new Set(heights).size, heights.join(', ')).toBe(1)
  // Under reduced motion it holds still (no countdown bar), but the arrows still page by hand.
  await expect(list(page).locator('[data-progress]')).toHaveCount(0)
  await expect(list(page).getByRole('button', { name: 'Next updates' })).toBeVisible()
})

test('a row opens its build in the full log, filtered', { tag: '@smoke' }, async ({ page }) => {
  await page.goto('/')
  const first = rows(page).first()
  await first.scrollIntoViewIfNeeded()
  const link = first.getByRole('link')
  // Screen readers hear the build and the entry, not the build alone.
  const title = (await first.locator('p').nth(1).innerText()).trim()
  await expect(link).toHaveAccessibleName(new RegExp(`^\\S.+ ${title.slice(0, 20).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`))
  const build = new URL((await link.getAttribute('href'))!, 'http://x').searchParams.get('build')!
  await link.click()
  await expect(page).toHaveURL(new RegExp(`/builds\\?build=${build}$`))
  await expect(page.locator('#activity li[data-entry]').first()).toHaveAttribute('data-build', build)
})

test("the card shows the month's changes and a bar per day, all in the HTML", async ({ page, request }) => {
  // Server-rendered: the card is complete, with its final numbers, before any JavaScript runs.
  const html = await (await request.get('/')).text()
  expect(html).toContain('changes shipped')
  expect(html).toContain('data-build-log="ready"')
  expect(html).not.toContain('last 6 months')

  await page.goto('/')
  await card(page).scrollIntoViewIfNeeded()
  await expect(card(page).locator('[data-month]')).toHaveText('October 2026')
  await expect(card(page).locator('[data-changes]')).toHaveText('101')
  // A slot per day of October; the 26 days so far are buttons, the rest still to come.
  await expect(card(page).locator('[data-chart] > *')).toHaveCount(31)
  await expect(card(page).locator('[data-chart] button')).toHaveCount(26)
})

/**
 * The card holds its month here (owner, 2026-11-25): the updates beside it
 * already move on by themselves, and two things moving side by side was too
 * much (round 9 of 2026-11-09). /builds, where the card stands alone, moves on.
 */
test.describe('with motion', () => {
  test.use({ contextOptions: { reducedMotion: 'no-preference' } })

  test('the card never moves on by itself beside the moving updates', { tag: '@cross-browser' }, async ({ page }) => {
    await page.goto('/')
    // An instant jump: with motion allowed the site scrolls smoothly.
    await card(page).evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
    await expect(card(page)).toHaveAttribute('data-in-view', '', { timeout: 20_000 })
    await page.mouse.move(1, 1)
    await expect(card(page)).not.toHaveAttribute('data-cycling', '')
    await page.waitForTimeout(6500)
    await expect(card(page).locator('[data-month]')).toHaveText('October 2026')
  })
})

/**
 * The months before (round 5 of 2026-11-02): arrows beside the card's month
 * go back through the months with updates, as far as the /builds feed's
 * 12-month window, and forward again, going round at either end (round 4 of
 * 2026-11-08); each is a whole month, its own figures, days and updates.
 * Only the month on screen is mounted.
 */
test('the month arrows go back through the year and round, and the updates follow the month', async ({ page }) => {
  await page.goto('/')
  await card(page).evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
  await expect(card(page)).toHaveAttribute('data-in-view', '', { timeout: 20_000 })
  const back = card(page).getByRole('button', { name: 'Older month' })
  const forward = card(page).getByRole('button', { name: 'Newer month' })
  const month = card(page).locator('[data-month]')

  await back.click()
  await expect(month).toHaveText('July 2026')
  // Its own updates, from that month, beside it.
  const earlier = strip(page).getByRole('group', { name: 'Latest in July 2026' })
  await expect(earlier).toBeVisible()
  // Its rows come on demand (fetched ahead as the pointer reached the arrow): wait for them.
  await expect(earlier.locator('li[data-row]').first()).toBeAttached()
  // textContent: on phones the row's <time> is hidden (its day rides on the name line).
  const days = await earlier.locator('li time').allTextContents()
  expect(days.length).toBeGreaterThan(0)
  expect(days.every((d) => d.toUpperCase().startsWith('JUL'))).toBe(true)
  await expect(card(page).locator('[data-changes]')).toHaveText('39')
  // A month picked with the arrows is announced, once.
  await expect(strip(page).locator('[aria-live="polite"]').filter({ hasText: 'July 2026: 39 changes shipped' })).toHaveCount(1)

  // Back to the newest month as it was.
  await forward.click()
  await expect(month).toHaveText('October 2026')
  await expect(rows(page)).toHaveCount(3)

  // The arrows go round (owner, round 4 of 2026-11-08): on from the newest is the oldest, and back.
  await forward.click()
  // (November 2025: NetTrailers' oldest month in the window, followed since 2026-11-26.)
  await expect(month).toHaveText('November 2025')
  await expect(strip(page).getByRole('group', { name: 'Latest in November 2025' })).toBeVisible()
  await back.click()
  await expect(month).toHaveText('October 2026')
})

/**
 * Only the first month's rows come with the page (2026-12-01): the whole
 * year's, rendered, was most of the homepage's weight. An earlier month's
 * load from /api/build-log/[month] when the visitor heads back to it.
 */
test.describe('earlier months load when asked for', () => {
  /** A row's id names its build, day and kind: `n8builds:2026-10-26:change`. */
  const rowIds = (text: string) => [...text.matchAll(/[a-z0-9-]+:(\d{4}-\d{2})-\d{2}:(?:change|release|highlight)/g)].map((m) => m[1])
  const monthRequest = (url: string) => /\/api\/build-log\/[^/]+$/.test(new URL(url).pathname)

  test("the page's HTML and its component payload carry only the first month's rows", async ({ request }) => {
    const html = await (await request.get('/')).text()
    // The RSC payload a client-side visit (or the logo's prefetch) asks for.
    const rsc = await (await request.get('/', { headers: { RSC: '1' } })).text()
    for (const text of [html, rsc]) {
      const months = new Set(rowIds(text))
      expect([...months]).toEqual(['2026-10'])
    }
    // Every month's card is there all the same: the arrows know which months exist.
    for (const month of ['July 2026', 'November 2025']) expect(html).toContain(`Latest in ${month}`)
    // The current month's rows are links in the markup, for a crawler as much as anyone.
    expect(html).toMatch(/<a [^>]*href="\/builds\?build=n8builds"/)
  })

  test('an earlier month is fetched ahead when its arrow is pointed at, and shows its rows', async ({ page }) => {
    const asked: string[] = []
    page.on('request', (r) => {
      if (monthRequest(r.url())) asked.push(new URL(r.url()).pathname)
    })
    await page.goto('/')
    await card(page).evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
    await expect(card(page)).toHaveAttribute('data-in-view', '', { timeout: 20_000 })
    expect(asked).toEqual([])

    const back = card(page).getByRole('button', { name: 'Older month' })
    await back.hover()
    await expect.poll(() => asked).toEqual(['/api/build-log/2026-07'])
    await back.click()
    const earlier = strip(page).getByRole('group', { name: 'Latest in July 2026' })
    await expect(earlier.getByRole('listitem').first()).toBeVisible()
    const days = await earlier.locator('li[data-row] time').allTextContents()
    expect(days.length).toBeGreaterThan(0)
    expect(days.every((d) => d.toUpperCase().startsWith('JUL'))).toBe(true)
    // Its rows link to their builds, as the first month's do.
    await expect(earlier.getByRole('listitem').first().getByRole('link')).toHaveAttribute('href', /^\/builds\?build=[a-z0-9-]+$/)
    // The move fetched the next month back too, so the next click is instant as well; nothing twice.
    await expect.poll(() => asked).toEqual(['/api/build-log/2026-07', '/api/build-log/2026-06'])
    await back.click()
    await expect(strip(page).getByRole('group', { name: 'Latest in June 2026' }).getByRole('listitem').first()).toBeVisible()
    // Back to the newest month, which never needed a request.
    await card(page).getByRole('button', { name: 'Newer month' }).click()
    await card(page).getByRole('button', { name: 'Newer month' }).click()
    await expect(rows(page)).toHaveCount(3)
    expect(asked.filter((p) => p.endsWith('/2026-10'))).toEqual([])
    expect(new Set(asked).size).toBe(asked.length)
  })

  // Warming finds the card's arrows by their names (BuildLogMonths' ARROWS): if they are
  // renamed, this fails instead of every switch quietly waiting on the network.
  test('focusing either month arrow fetches the month it leads to, and re-renders nothing', async ({ page }) => {
    const asked: string[] = []
    page.on('request', (r) => {
      if (monthRequest(r.url())) asked.push(new URL(r.url()).pathname)
    })
    await page.goto('/')
    await card(page).evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
    await expect(card(page)).toHaveAttribute('data-in-view', '', { timeout: 20_000 })
    // Any change inside the updates while the arrows are focused would be a re-render under the keyboard.
    await strip(page).locator('[data-latest]').evaluate((el) => {
      const w = window as unknown as { __changes: number }
      w.__changes = 0
      new MutationObserver((records) => (w.__changes += records.length)).observe(el, {
        subtree: true,
        childList: true,
        attributes: true,
        characterData: true,
      })
    })
    await card(page).getByRole('button', { name: 'Older month' }).focus()
    await expect.poll(() => asked).toEqual(['/api/build-log/2026-07'])
    // Newer from the newest month goes round to the oldest.
    await card(page).getByRole('button', { name: 'Newer month' }).focus()
    await expect.poll(() => asked).toEqual(['/api/build-log/2026-07', '/api/build-log/2025-11'])
    await page.waitForLoadState('networkidle')
    expect(await page.evaluate(() => (window as unknown as { __changes: number }).__changes)).toBe(0)
  })

  test('while a month loads the list holds its place and height, and nothing moves when it arrives', async ({ page }) => {
    let release = () => {}
    const held = new Promise<void>((resolve) => (release = resolve))
    await page.route(
      (url) => monthRequest(url.href),
      async (route) => {
        await held
        await route.continue()
      },
    )
    await page.goto('/')
    const box = strip(page).locator('[data-log-months]')
    await card(page).evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
    await expect(card(page)).toHaveAttribute('data-in-view', '', { timeout: 20_000 })
    const height = () => box.evaluate((el) => el.getBoundingClientRect().height)
    const before = await height()

    await card(page).getByRole('button', { name: 'Older month' }).click()
    await expect(card(page).locator('[data-month]')).toHaveText('July 2026')
    const waiting = strip(page).getByRole('group', { name: 'Latest in July 2026' })
    await expect(waiting).toHaveAttribute('aria-busy', 'true')
    // Quiet placeholders once the wait is long enough to notice, in a page of row slots.
    await expect(waiting.locator('[data-row-placeholder]')).toHaveCount(3)
    expect(Math.abs((await height()) - before)).toBeLessThan(0.5)
    // A day picked meanwhile says its entries are on their way, not that it has none.
    await card(page).locator('[data-chart] button[tabindex="0"]').focus()
    await page.keyboard.press('ArrowLeft')
    await expect(strip(page).locator('[data-day-empty="loading"]')).toHaveText("Loading that day's entries…")
    await page.keyboard.press('Escape')
    await expect(strip(page).locator('[data-day-rows]')).toHaveCount(0)

    release()
    await expect(waiting.getByRole('listitem').first()).toBeVisible()
    await expect(waiting).not.toHaveAttribute('aria-busy', 'true')
    expect(Math.abs((await height()) - before)).toBeLessThan(0.5)
  })

  test("a month that can't be loaded says so, and Try again brings it", async ({ page }) => {
    let fail = true
    await page.route(
      (url) => monthRequest(url.href),
      (route) => (fail ? route.fulfill({ status: 503, body: 'down' }) : route.continue()),
    )
    await page.goto('/')
    const box = strip(page).locator('[data-log-months]')
    await card(page).evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
    await expect(card(page)).toHaveAttribute('data-in-view', '', { timeout: 20_000 })
    const before = await box.evaluate((el) => el.getBoundingClientRect().height)

    await card(page).getByRole('button', { name: 'Older month' }).click()
    const failed = strip(page).getByRole('group', { name: 'Latest in July 2026' })
    await expect(failed.locator('[data-rows-error]')).toContainText("This month's updates couldn't be loaded.")
    await expect(failed).not.toHaveAttribute('aria-busy', 'true')
    expect(Math.abs((await box.evaluate((el) => el.getBoundingClientRect().height)) - before)).toBeLessThan(0.5)
    // The card itself is whole: its month, figures and days came with the page.
    await expect(card(page).locator('[data-changes]')).toHaveText('39')

    fail = false
    const retry = failed.getByRole('button', { name: 'Try again' })
    await retry.focus()
    await page.keyboard.press('Enter')
    await expect(failed.getByRole('listitem').first()).toBeVisible()
    // Focus, on the Try again that went with the failure, goes to the first row.
    await expect(failed.getByRole('listitem').first().getByRole('link')).toBeFocused()
  })
})

test('"See the full build log" goes to /builds', { tag: '@smoke' }, async ({ page }) => {
  await page.goto('/')
  await strip(page).getByRole('link', { name: 'See the full build log' }).click()
  await expect(page).toHaveURL(/\/builds$/)
  await expect(page.getByRole('heading', { level: 1, name: 'The build log' })).toBeVisible()
})

test('works from the keyboard: the button, the card, each row', { tag: '@cross-browser' }, async ({ page }) => {
  await page.goto('/')
  const button = strip(page).getByRole('link', { name: 'See the full build log' })
  await button.scrollIntoViewIfNeeded()
  await expect(card(page)).toHaveAttribute('data-in-view', '', { timeout: 20_000 })
  const rowCount = await rows(page).count()
  await button.focus()
  // The card sits left of the rows: its month arrows (both ways, they go round), the chart
  // (one stop: the last day so far), its "Full build log" link, then the updates' rows.
  await page.keyboard.press('Tab')
  await expect(card(page).getByRole('button', { name: 'Older month' })).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(card(page).getByRole('button', { name: 'Newer month' })).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(card(page).getByRole('button', { name: /^Monday, October 26:/ })).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(card(page).getByRole('link', { name: 'Full build log' })).toBeFocused()
  // Resting on the chart's day picks it, and the list shows that day's entries after 160ms (the
  // pages go inert); leaving the chart puts the pages back. A Tab pressed before then finds the
  // day's one row (no page arrows) or a row that is about to be replaced, and how slow the runner
  // is decides which (mobile-chrome on CI, 2026-12-01). So let it settle.
  await expect(strip(page).locator('[data-day-rows]')).toHaveCount(0)
  await expect(strip(page).locator('[data-latest]')).not.toHaveAttribute('inert')
  const order: string[] = []
  for (let i = 0; i < rowCount; i++) {
    await page.keyboard.press('Tab')
    order.push(
      await page.evaluate(() => {
        const el = document.activeElement
        return el?.getAttribute('href') ?? `<${el?.tagName.toLowerCase()} ${el?.getAttribute('aria-label') ?? ''}>`
      }),
    )
  }
  expect(order.every((href) => href.startsWith('/builds?build=')), order.join(', ')).toBe(true)
  // Then the pages' arrows (no pause button under reduced motion): Enter pages on, and focus stays put.
  await page.keyboard.press('Tab')
  await expect(list(page).getByRole('button', { name: 'Previous updates' })).toBeFocused()
  await page.keyboard.press('Tab')
  const next = list(page).getByRole('button', { name: 'Next updates' })
  await expect(next).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(position(page)).toHaveText(/^2 \/ \d+$/)
  await expect(next).toBeFocused()

  // The focused row shows a ring.
  await rows(page).first().locator('a').first().focus()
  // The whole row is its link, so the ring is its own outline.
  const ring = await page.evaluate(() => getComputedStyle(document.activeElement!).outlineStyle)
  expect(ring).not.toBe('none')
})

test('tabbing off a day the list followed puts the latest changes back at once', { tag: '@cross-browser' }, async ({ page }) => {
  // The page's timers run on a clock the test holds still, so the 160ms the list waits to follow a
  // day and the 320ms it waits to go back are stepped by hand, not raced against a loaded machine.
  await page.clock.install()
  await page.goto('/')
  await strip(page).scrollIntoViewIfNeeded()
  await expect(card(page)).toHaveAttribute('data-in-view', '', { timeout: 20_000 })
  await page.clock.pauseAt(new Date(Date.now() + 60_000))
  await card(page).getByRole('button', { name: /^Monday, October 26:/ }).focus()
  // Resting on the day for the follow delay makes the list show that day's entries instead.
  await page.clock.runFor(200)
  await expect(strip(page).locator('[data-day-rows]')).toBeVisible()
  await page.keyboard.press('Tab')
  await expect(card(page).getByRole('link', { name: 'Full build log' })).toBeFocused()
  // Keyboard focus has left the chart: the latest changes are back with no time passing (a pointer
  // would have the list wait the return delay, which the held clock never lets run out).
  await expect(strip(page).locator('[data-day-rows]')).toHaveCount(0)
  // So the next Tab reaches the latest changes' first row, not the day's entries.
  await expect(strip(page).locator('[data-latest]')).not.toHaveAttribute('inert')
  await page.keyboard.press('Tab')
  await expect(strip(page).locator('[data-latest] a:focus')).toHaveCount(1)
})

/**
 * 2026-12-02: the latest changes were hidden with `visibility` while a day showed. Visibility is
 * inherited, and under reduced motion every element transitions every property (globals.css), so
 * bringing the list back ran a visibility transition down each level of it, a frame per level: its
 * links and arrows still read `hidden` for a while, and on a loaded WebKit one that had been focused
 * lost focus to the page (or Tab skipped them). Measured the moment the list is back, so no load is
 * needed: the old version had 6 to 11 of them hidden here on every engine, every time.
 */
test('the latest changes are focusable the moment they come back from a day', { tag: '@cross-browser' }, async ({ page }) => {
  await page.goto('/')
  await strip(page).scrollIntoViewIfNeeded()
  await expect(card(page)).toHaveAttribute('data-in-view', '', { timeout: 20_000 })
  await card(page).getByRole('button', { name: /^Monday, October 26:/ }).focus()
  await expect(strip(page).locator('[data-day-rows]')).toBeVisible()
  // Read in the same task the list stops being inert (a MutationObserver's callback), and on each
  // frame for a second after.
  await strip(page).locator('[data-latest]').evaluate((latest) => {
    const seen = { hidden: 0, visibilityTransitions: 0, back: false }
    ;(window as unknown as { __back: typeof seen }).__back = seen
    const look = () => {
      const hidden = [...latest.querySelectorAll('a, button')].filter((el) => getComputedStyle(el).visibility !== 'visible').length
      const moving = document
        .getAnimations()
        .filter((a) => a instanceof CSSTransition && a.transitionProperty === 'visibility' && latest.contains((a.effect as KeyframeEffect).target as Node)).length
      seen.hidden = Math.max(seen.hidden, hidden)
      seen.visibilityTransitions = Math.max(seen.visibilityTransitions, moving)
    }
    new MutationObserver(() => {
      if (latest.hasAttribute('inert') || seen.back) return
      seen.back = true
      look()
      const until = performance.now() + 1000
      requestAnimationFrame(function frame() {
        look()
        if (performance.now() < until) requestAnimationFrame(frame)
      })
    }).observe(latest, { attributes: true, attributeFilter: ['inert'] })
  })
  // Off the chart by keyboard: the latest changes come back at once.
  await page.keyboard.press('Tab')
  await expect(strip(page).locator('[data-day-rows]')).toHaveCount(0)
  await expect.poll(() => page.evaluate(() => (window as unknown as { __back: { back: boolean } }).__back.back)).toBe(true)
  await page.waitForTimeout(1100)
  expect(await page.evaluate(() => (window as unknown as { __back: unknown }).__back)).toEqual({ hidden: 0, visibilityTransitions: 0, back: true })
})

test("a day's rows stay put while focus is inside them, and the latest changes return once it leaves", { tag: '@cross-browser' }, async ({ page }) => {
  // The page's timers run on a clock the test holds still, so the 160ms and the 320ms are stepped by
  // hand, not raced against a loaded machine.
  await page.clock.install()
  await page.goto('/')
  await strip(page).scrollIntoViewIfNeeded()
  await expect(card(page)).toHaveAttribute('data-in-view', '', { timeout: 20_000 })
  await page.clock.pauseAt(new Date(Date.now() + 60_000))
  // A pointer resting on the build log (off the list and the chart, so it picks nothing) makes the
  // list wait RETURN_MS before it goes back, which is the window a Tab can land in.
  // (The padding at the box's right edge since 2026-12-12: the release-kit ad that the pointer
  // rested on left the homepage, and a pointer on the card itself would keep the day picked.)
  const months = strip(page).locator('[data-log-months]')
  const box = (await months.boundingBox())!
  await months.hover({ position: { x: box.width - 4, y: box.height - 28 } })
  await card(page).getByRole('button', { name: /^Monday, October 26:/ }).focus()
  await page.clock.runFor(200)
  const dayRows = strip(page).locator('[data-day-rows]')
  await expect(dayRows).toBeVisible()
  // The pointer is on the build log, so the hidden list is inert (and the browser has applied that:
  // reading a layout value makes it settle its styles before the Tab picks its target).
  await expect(strip(page).locator('[data-latest]')).toHaveAttribute('inert', '')
  // Hidden by opacity, never by `visibility`: visibility is inherited, and under reduced motion
  // every element transitions every property (globals.css), so bringing the list back ran a
  // visibility transition down it a level a frame, and on a loaded WebKit a focused row or page
  // arrow read `hidden` for most of a second and lost focus to the page (2026-12-02).
  expect(await strip(page).locator('[data-latest]').evaluate((el) => getComputedStyle(el).visibility)).toBe('visible')
  await page.evaluate(() => document.body.getBoundingClientRect())
  await page.keyboard.press('Tab')
  await expect(card(page).getByRole('link', { name: 'Full build log' })).toBeFocused()
  await expect(dayRows).toBeVisible()
  // Into the day's first row, before the return delay has run out. The hidden paged list is no
  // Tab stop meanwhile (WebKit once stopped on one of its rows, 2026-11-30).
  await page.keyboard.press('Tab')
  const inLatest = () => page.evaluate(() => !!document.activeElement?.closest('[data-latest]'))
  expect(await inLatest()).toBe(false)
  await expect(dayRows.locator('a:focus')).toHaveCount(1)
  // The return delay runs out with focus on that row: the row stays, and so does focus.
  await page.clock.runFor(1000)
  await expect(dayRows).toBeVisible()
  await expect(dayRows.locator('a:focus')).toHaveCount(1)
  expect(await page.evaluate(() => document.activeElement === document.body)).toBe(false)
  // Tabbing on out of the day's rows lets the latest changes come back after the return delay.
  for (let i = 0; i < 4 && (await dayRows.locator('a:focus').count()); i++) {
    await page.keyboard.press('Tab')
    expect(await inLatest()).toBe(false)
  }
  await expect(dayRows.locator('a:focus')).toHaveCount(0)
  await page.clock.runFor(1000)
  await expect(dayRows).toHaveCount(0)
  await expect(strip(page).locator('[data-latest]')).not.toHaveAttribute('inert')
})

test('phones show three updates at a time too, with the date on the name line', { tag: '@cross-browser' }, async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await page.goto('/')
  await strip(page).scrollIntoViewIfNeeded()
  await expect(rows(page)).toHaveCount(3)
  await expect(rows(page).first().locator('time')).toBeHidden()
  await expect(rows(page).first().locator('p').first()).toContainText(/Oct \d+/)
  // Nothing in the strip is wider than the screen.
  expect(await strip(page).evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
})

test('on /builds, an ad for release-kit: what it sets up, its one-command install, and Get release-kit with its stars', { tag: '@cross-browser' }, async ({ page }) => {
  // Not in the homepage's build log any more (owner, 2026-12-12: it did not fit there).
  await page.goto('/')
  await expect(strip(page).getByRole('complementary')).toHaveCount(0)
  await page.goto('/builds')
  // A product ad, not a note (round 6 of 2026-11-09).
  const ad = page.getByRole('complementary', { name: 'release-kit Releases that write themselves' })
  await ad.scrollIntoViewIfNeeded()
  await expect(ad).toContainText('Open source · MIT')
  // What it does (round 9 of 2026-11-09): three plain bullets, no check boxes, and a page on how it works.
  const points = ad.getByRole('list', { name: 'What release-kit does' }).getByRole('listitem')
  await expect(points).toHaveText(['Checks every commit message', 'Picks each version for you', 'Writes the notes, and this log'])
  await expect(points.locator('svg')).toHaveCount(0)
  await expect(ad.getByRole('link', { name: 'How it works' })).toHaveAttribute('href', '/builds/release-kit')
  await expect(ad).toContainText('Set it up with one command')
  await expect(ad.locator('[data-release-kit-install]')).toHaveText('$ npx --allow-git=root github:n8watkins/release-kit .')
  const link = ad.getByRole('link', { name: /^Get release-kit/ })
  await expect(link).toHaveAttribute('href', 'https://github.com/n8watkins/release-kit')
  await expect(link).toHaveAttribute('target', '_blank')
  await expect(link).toHaveAccessibleName(/on GitHub/)
  await expect(link.locator('svg')).toHaveCount(1)
  // Its star, beside it: the live count when it has one (the fixture has none for release-kit, so just the star).
  const star = ad.getByRole('link', { name: /^Star release-kit on GitHub/ })
  await expect(star).toHaveAttribute('href', 'https://github.com/n8watkins/release-kit')
  await expect(star.locator('[data-stars]')).toHaveCount(0)
  // "release-kit" never breaks at its hyphen.
  const lines = await ad.locator('#release-kit-name').evaluate((el) => new Set([...el.getClientRects()].map((r) => Math.round(r.top))).size)
  expect(lines).toBe(1)
  // Nothing in it spills past its column.
  expect(await ad.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
  // "Releases that write themselves" on one line at desktop width (round 9 of 2026-11-09).
  if ((page.viewportSize()?.width ?? 0) >= 1100) {
    const headline = await ad.locator('#release-kit-ad').evaluate((el) => new Set([...el.getClientRects()].map((r) => Math.round(r.top))).size)
    expect(headline).toBe(1)
  }
})

async function installClock(page: Page) {
  await page.route('https://challenges.cloudflare.com/**', (route) => route.abort())
  await page.clock.install()
}

/**
 * Opens the homepage on a clock the test drives. The page loads in real time;
 * the clock stops while the list is still below the fold (so its timer hasn't
 * started), then the list is brought into view and waits there, its timer
 * running only when the test moves the clock on. The clock jumps
 * (fastForward) rather than runs: running it would also play every frame of
 * the homepage's other animations, which WebKit works through slowly.
 * Returns how many updates the month has.
 */
async function openList(page: Page) {
  await installClock(page)
  await page.goto('/')
  await expect(list(page)).toBeAttached()
  await expect(list(page)).not.toHaveAttribute('data-in-view')
  // The page's clock keeps running while this is sent: aim a little ahead,
  // and again if a loaded machine let it pass the mark first.
  await expect(async () => {
    const now = await page.evaluate(() => Date.now())
    await page.clock.pauseAt(now + 500)
  }).toPass({ timeout: 10_000 })
  // An instant jump: with motion allowed the site scrolls smoothly.
  await list(page).evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
  await expect(list(page)).toHaveAttribute('data-in-view', '', { timeout: 20_000 })
  await page.mouse.move(0, 0)
  // The jump only fires a timer already set: wait for the list to set it.
  await expect(list(page)).toHaveAttribute('data-cycling', '')
  return allRows(page).count()
}

// Without scrolling: on a phone that link sits above the list, and focus() scrolled the list off
// screen, which holds the cycle too, but only once the page noticed (mobile Safari, nightly 2026-11-20).
const focusAway = (page: Page) =>
  strip(page)
    .getByRole('link', { name: 'See the full build log' })
    .evaluate((el: HTMLElement) => el.focus({ preventScroll: true }))

/**
 * The updates, a page of three at a time (round 9 of 2026-11-09: the owner's
 * favourite, the 2026-11-02 version, brought back): every 4 seconds the rows
 * fade out to the right one after another and the next page's fade in from
 * the left behind them, staggered; the bar at the foot counts down to the
 * next page and starts over with it.
 */
test.describe('paging', () => {
  test.use({ contextOptions: { reducedMotion: 'no-preference' } })

  test('moves on a page by itself every 4 seconds, round the month, and never announces it', async ({ page }) => {
    const count = await openList(page)
    const { pages, rowsOn, at } = paging(count)
    expect(pages).toBeGreaterThan(2)
    expect(await shownRows(page)).toEqual(asText(rowsOn(0)))
    // The countdown: it fills over the page's 4 seconds, and starts over with each page.
    await expect(list(page).locator('[data-progress]')).toHaveCSS('animation-duration', '4s')
    await expect(list(page).locator('[data-progress]')).toHaveCSS('animation-play-state', 'running')
    await page.clock.fastForward(3900)
    await expect(position(page)).toHaveText(at(1))
    await page.clock.fastForward(200)
    await expect(position(page)).toHaveText(at(2))
    expect(await shownRows(page)).toEqual(asText(rowsOn(1)))
    // A full page, even the last (it wraps round to the newest), then round to the start.
    await expect(rows(page)).toHaveCount(3)
    for (let n = 3; n <= pages + 1; n++) {
      await expect(list(page)).toHaveAttribute('data-cycling', '')
      await page.clock.fastForward(4100)
      await expect(position(page)).toHaveText(at(n > pages ? 1 : n))
    }
    await expect(live(page)).toHaveText('')
  })

  test('fades the old rows out to the right one after another, and the new ones in from the left', { tag: '@cross-browser' }, async ({ page }) => {
    const count = await openList(page)
    // Clicked and read in one go: the fade starts with the click (before
    // paint) and is over in under a second, which a slow browser can spend
    // between two separate steps.
    const flights = await list(page).evaluate(async (el) => {
      el.querySelector<HTMLButtonElement>('button[aria-label="Next updates"]')!.click()
      // React commits a click's update in a microtask; the fade starts in that commit.
      await Promise.resolve()
      return [...el.querySelectorAll('li[data-row]')].flatMap((li) =>
        li.getAnimations().filter((a) => !(a instanceof CSSTransition)).map((a) => {
          const timing = a.effect!.getComputedTiming()
          const frames = (a.effect as KeyframeEffect).getKeyframes()
          return { row: Number(li.getAttribute('data-row')), delay: Number(timing.delay), from: Number(frames[0].opacity), first: String(frames[0].transform), to: String(frames.at(-1)!.transform) }
        }),
      )
    })
    const out = flights.filter((f) => f.from === 1)
    const into = flights.filter((f) => f.from === 0)
    const { rowsOn } = paging(count)
    expect(out.map((f) => f.row)).toEqual(rowsOn(0))
    expect(into.map((f) => f.row)).toEqual(rowsOn(1))
    // Out to the right, each a beat after the one above it.
    expect(out.every((f) => /translateX\(28px\)/.test(f.to))).toBe(true)
    for (let i = 1; i < out.length; i++) expect(out[i].delay).toBeGreaterThan(out[i - 1].delay)
    // In from the left after the rows they replace, staggered the same way.
    expect(into.every((f) => /translateX\(-20px\)/.test(f.first))).toBe(true)
    for (let i = 0; i < into.length; i++) expect(into[i].delay).toBeGreaterThan(out[i].delay)
    for (let i = 1; i < into.length; i++) expect(into[i].delay).toBeGreaterThan(into[i - 1].delay)
  })

  test('holds while hovered, and picks up where it left off', { tag: '@cross-browser' }, async ({ page }) => {
    const { at } = paging(await openList(page))
    await page.clock.fastForward(2000)
    await list(page).hover()
    await expect(list(page)).not.toHaveAttribute('data-cycling')
    await expect(list(page).locator('[data-progress]')).toHaveCSS('animation-play-state', 'paused')
    await page.clock.fastForward(HOLD_MS)
    await expect(position(page)).toHaveText(at(1))
    await page.mouse.move(0, 0)
    await expect(list(page)).toHaveAttribute('data-cycling', '')
    // Two seconds were left of its turn, not a fresh four.
    await page.clock.fastForward(2100)
    await expect(position(page)).toHaveText(at(2))
  })

  test('holds while focused', { tag: '@cross-browser' }, async ({ page }) => {
    const { at } = paging(await openList(page))
    await rows(page).first().getByRole('link').focus()
    await expect(list(page)).not.toHaveAttribute('data-cycling')
    await page.clock.fastForward(HOLD_MS)
    await expect(position(page)).toHaveText(at(1))
    await focusAway(page)
    await expect(list(page)).toHaveAttribute('data-cycling', '')
    await page.clock.fastForward(4100)
    await expect(position(page)).toHaveText(at(2))
  })

  test('holds while off screen or while the tab is hidden', { tag: '@cross-browser' }, async ({ page }) => {
    const { at } = paging(await openList(page))
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
    await expect(list(page)).not.toHaveAttribute('data-in-view')
    await expect(list(page)).not.toHaveAttribute('data-cycling')
    await page.clock.fastForward(HOLD_MS)
    await expect(position(page)).toHaveText(at(1))

    await list(page).evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
    await expect(list(page)).toHaveAttribute('data-in-view', '', { timeout: 20_000 })
    const setHidden = (hidden: boolean) =>
      page.evaluate((hidden) => {
        Object.defineProperty(document, 'visibilityState', { value: hidden ? 'hidden' : 'visible', configurable: true })
        document.dispatchEvent(new Event('visibilitychange'))
      }, hidden)
    await setHidden(true)
    await expect(list(page)).not.toHaveAttribute('data-cycling')
    await page.clock.fastForward(HOLD_MS)
    await expect(position(page)).toHaveText(at(1))
    await setHidden(false)
    await expect(list(page)).toHaveAttribute('data-cycling', '')
    await page.clock.fastForward(4100)
    await expect(position(page)).toHaveText(at(2))
  })

  test('the arrows and arrow keys page either way, wrapping, and announce each move', { tag: '@cross-browser' }, async ({ page }) => {
    const count = await openList(page)
    const next = list(page).getByRole('button', { name: 'Next updates' })
    const previous = list(page).getByRole('button', { name: 'Previous updates' })
    const { pages, rowsOn, at } = paging(count)
    await next.click()
    await expect(position(page)).toHaveText(at(2))
    await expect(live(page)).toHaveText(new RegExp(`^Updates ${rowsOn(1)[0] + 1} to ${rowsOn(1)[2] + 1} of ${count}: `))
    await previous.click()
    await previous.click()
    // Back past the first page wraps round to the last.
    await expect(position(page)).toHaveText(at(pages))

    // From the keyboard: arrows page while focus is in the list, and focus
    // follows to the new page's first row rather than staying on a hidden one.
    await rows(page).first().getByRole('link').focus()
    await page.keyboard.press('ArrowRight')
    await expect(position(page)).toHaveText(at(1))
    await expect(allRows(page).first().getByRole('link')).toBeFocused()
    await page.keyboard.press('ArrowLeft')
    await expect(position(page)).toHaveText(at(pages))
    await expect(list(page).locator(`li[data-row="${rowsOn(pages - 1)[0]}"] a`).first()).toBeFocused()
  })

  test('the pause button stops it for good, and play starts it again', async ({ page }) => {
    const { at } = paging(await openList(page))
    // From the keyboard, so the pointer never rests on the list (hovering holds it too).
    await list(page).getByRole('button', { name: 'Pause rotation' }).focus()
    await page.keyboard.press('Enter')
    await expect(list(page).getByRole('button', { name: 'Resume rotation' })).toBeFocused()
    await focusAway(page)
    await expect(list(page)).not.toHaveAttribute('data-cycling')
    await page.clock.fastForward(HOLD_MS)
    await expect(position(page)).toHaveText(at(1))
    await list(page).getByRole('button', { name: 'Resume rotation' }).focus()
    await page.keyboard.press('Enter')
    await expect(list(page).getByRole('button', { name: 'Pause rotation' })).toBeFocused()
    await focusAway(page)
    await expect(list(page)).toHaveAttribute('data-cycling', '')
    await page.clock.fastForward(4100)
    await expect(position(page)).toHaveText(at(2))
  })
})

test('reduced motion: nothing moves by itself, and the arrows swap pages without a fade', { tag: '@cross-browser' }, async ({ page }) => {
  await installClock(page)
  await page.goto('/')
  await list(page).scrollIntoViewIfNeeded()
  await expect(list(page)).toHaveAttribute('data-in-view', '', { timeout: 20_000 })
  const { at } = paging(await allRows(page).count())
  await page.clock.fastForward(HOLD_MS * 2)
  await expect(position(page)).toHaveText(at(1))
  await expect(list(page)).not.toHaveAttribute('data-cycling')
  await expect(list(page).locator('[data-progress]')).toHaveCount(0)
  await list(page).getByRole('button', { name: 'Next updates' }).click()
  await expect(position(page)).toHaveText(at(2))
  // No fade of its own (the site's reduced-motion rule turns every CSS
  // transition into an instant one, which WebKit still lists, so those are skipped).
  expect(
    await list(page).evaluate((el) => [...el.querySelectorAll('li')].flatMap((li) => li.getAnimations().filter((a) => !(a instanceof CSSTransition))).length),
  ).toBe(0)
})

for (const width of [1280, 820, 390]) {
  test(`every month's card is the same height, and so is every latest change (${width}px)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/')
    const box = strip(page).locator('[data-log-months]')
    await box.scrollIntoViewIfNeeded()
    await expect(card(page)).toHaveAttribute('data-in-view', '', { timeout: 20_000 })
    const months = Number(await box.getAttribute('data-log-months'))
    expect(months).toBeGreaterThan(2)
    const seen: { month: string; card: number; rows: number[]; text: number[]; cut: number[] }[] = []
    for (let i = 0; i < months; i++) {
      // An earlier month's rows load on demand: measure them once they are in.
      await expect(box.locator('[data-rows-status]')).toHaveCount(0)
      seen.push(
        await box.evaluate((el) => ({
          month: el.querySelector('[data-month]')!.textContent!,
          card: el.getBoundingClientRect().height,
          rows: [...el.querySelectorAll('li[data-shown]')].map((li) => li.getBoundingClientRect().height),
          // Two lines of text under the mono line in every row, the detail line kept when empty.
          text: [...el.querySelectorAll('[data-row-text]')].map((t) => t.children.length),
          // How far the detail line reaches past the room it has: above 0, the bottoms of its letters are cut off.
          cut: [...el.querySelectorAll('[data-row-text]')].map((t) => t.lastElementChild!.getBoundingClientRect().bottom - t.getBoundingClientRect().bottom),
        })),
      )
      const shown = seen.at(-1)!.month
      await card(page).getByRole('button', { name: 'Older month' }).click()
      await expect(card(page).locator('[data-month]')).not.toHaveText(shown)
    }
    expect(new Set(seen.map((m) => m.month)).size).toBe(months)
    const heights = seen.map((m) => m.card)
    expect(Math.max(...heights) - Math.min(...heights), JSON.stringify(seen)).toBeLessThan(0.5)
    const rows = seen.flatMap((m) => m.rows)
    expect(Math.max(...rows) - Math.min(...rows)).toBeLessThan(0.5)
    expect(seen.flatMap((m) => m.text).every((n) => n === 2)).toBe(true)
    // A release's version is in another font, which once made its title line taller (2026-12-25).
    expect(Math.max(...seen.flatMap((m) => m.cut)), 'the detail line fits its room').toBeLessThanOrEqual(0)
    // Paging through a month's changes keeps it too.
    const before = await box.evaluate((el) => el.getBoundingClientRect().height)
    for (let i = 0; i < 4; i++) await strip(page).getByRole('button', { name: 'Next updates' }).click()
    expect(Math.abs((await box.evaluate((el) => el.getBoundingClientRect().height)) - before)).toBeLessThan(0.5)
  })
}

test('the updates take the full width beside the month card, with no hole to the right', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  await card(page).scrollIntoViewIfNeeded()
  const box = (await strip(page).locator('[data-log-months]').boundingBox())!
  const updates = (await list(page).boundingBox())!
  expect(box.x + box.width - (updates.x + updates.width)).toBeLessThan(40)
})

/**
 * Round 7 of 2026-11-09 (owner): a white box showed when the card's controls
 * were clicked or tapped. None of them draws a box for a pointer (no tap
 * highlight, no background behind a day, no text selection on a quick
 * double click); the keyboard still gets a ring, and a month arrow keeps focus
 * when its month changes.
 */
test('no box for a click or a tap on the card, a ring for the keyboard, and the arrow keeps focus', async ({ page }) => {
  await page.goto('/')
  await card(page).evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
  await expect(card(page)).toHaveAttribute('data-in-view', '', { timeout: 20_000 })
  const box = strip(page).locator('[data-log-months]')
  // No tap highlight where a browser draws one (Firefox has no such property, and no highlight).
  if (await page.evaluate(() => CSS.supports('-webkit-tap-highlight-color', 'transparent'))) {
    await expect(box).toHaveCSS('-webkit-tap-highlight-color', 'rgba(0, 0, 0, 0)')
  }
  // A day: no box behind it, and a quick double click selects nothing.
  const day = card(page).getByRole('button', { name: /^Thursday, October 22:/ })
  await day.hover()
  await expect(day).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
  await day.dblclick()
  expect(await page.evaluate(() => String(getSelection()))).toBe('')
  // (The updates are hidden while the hovered day's own show in their place, so found by name with hidden ones.)
  for (const control of [card(page).locator('[data-chart]'), strip(page).getByRole('button', { name: 'Next updates', includeHidden: true })]) {
    await expect(control).toHaveCSS('user-select', 'none')
  }
  await page.mouse.move(1, 1)
  // The keyboard: Enter on a month arrow changes the month and leaves focus on the arrow, with its ring.
  const back = card(page).getByRole('button', { name: 'Older month' })
  // Reached by Tab, as a keyboard visitor does: Firefox draws no focus-visible ring for a
  // focus() made after the mouse clicks above, nor once a key is pressed there.
  await back.focus()
  await page.keyboard.press('Shift+Tab')
  await page.keyboard.press('Tab')
  await expect(back).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(strip(page).locator('[data-month]')).not.toHaveText('October 2026')
  await expect(back).toBeFocused()
  expect(await back.evaluate((el) => getComputedStyle(el).boxShadow)).not.toBe('none')
})
