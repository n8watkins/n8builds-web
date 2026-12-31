import { test, expect, type Locator, type Page } from '@playwright/test'
import { asLinux, asMac, asPhone, asWindows } from './platform'

/**
 * The homepage Lab and its ends: the featured rows (OpenPing first), the hero
 * gives a hiring visitor a direct route to the portfolio, and the page closes
 * with "Use this as a template". Scribe's row is the same component, on
 * /loadout's "Apps and tools I've built" (2026-11-01; named so since 2026-12-02), so the row tests cover it there.
 *
 * Since 2026-11-08 a row only says what the build is and invites you to try it:
 * one primary button to the live thing, "Full story" (its build page) and the
 * Star | GitHub split button. The stack, the features and every other way in
 * are on the build page; there is no Details dialog.
 */

test.use({ contextOptions: { reducedMotion: 'reduce' } })

/** Where each row lives: Scribe on /loadout, the featured builds in the homepage Lab. */
const ROW_PAGE: Record<string, string> = { Scribe: '/loadout', OpenPing: '/', 'Portfolio Rank': '/' }
const ROWS = Object.keys(ROW_PAGE)
/** Each row's slug and repository under github.com/n8watkins. */
const SLUG: Record<string, string> = { Scribe: 'scribe', OpenPing: 'openping', 'Portfolio Rank': 'portfolio-rank' }
const REPO: Record<string, string> = { Scribe: 'scribe', OpenPing: 'open-ping', 'Portfolio Rank': 'portfolio-rank' }
/** Each row's one primary action, to the live thing. */
const PRIMARY: Record<string, [RegExp, string]> = {
  Scribe: [/^Download for Windows/, '/download/scribe'],
  // The self-host guide (owner, 2026-12-13: "Host your own"); the landing page is on its build page.
  OpenPing: [/^Host your own/, 'https://openping.n8builds.dev/install'],
  // The vote itself, not its homepage.
  'Portfolio Rank': [/^Vote in a face-off/, 'https://portfoliorank.dev/play'],
}

/** The row's article, opening its page first unless it is already open. */
async function rowOf(page: Page, title: string) {
  const path = ROW_PAGE[title]
  if (new URL(page.url()).pathname !== path) await page.goto(path)
  return page.getByRole('article', { name: title })
}

/**
 * Makes the page's browser report Windows, or a Mac, through Chromium's client
 * hint (the rows read it first). Playwright's desktop browsers already claim
 * Windows in their user agent; its phones don't.
 */

/** A row's three controls: the primary action, Full story and the Star | GitHub group. */
const controls = (row: Locator, title: string) => [
  row.getByRole('link', { name: PRIMARY[title][0] }),
  row.getByRole('link', { name: `Full story of ${title}`, exact: true }),
  row.getByRole('group', { name: `${title} on GitHub` }),
]

test('the Lab leads with the featured builds, OpenPing first, each with its icon and a way to its build page', { tag: '@smoke' }, async ({ page }) => {
  await page.goto('/')
  const featured = page.locator('#featured')
  await featured.scrollIntoViewIfNeeded()
  // The part's own heading, then one per row.
  await expect(featured.getByRole('heading', { level: 3 })).toHaveText(['Featured', 'OpenPing', 'Portfolio Rank'])
  // Just "Featured" since 2026-11-09, with no blurb and no checks of its own (they sit under "The Lab").
  await expect(featured).not.toContainText('Free to use and open source')
  await expect(featured.getByRole('list', { name: 'Open source' })).toHaveCount(0)
  // The Featured part comes first, right under the Lab's intro: no "My daily drivers" (Scribe moved to the Loadout).
  await expect(page.locator('#my-tools')).toHaveCount(0)
  await expect(page.locator('#lab').getByRole('article', { name: 'Scribe' })).toHaveCount(0)
  await expect(page.locator('#lab')).not.toContainText('My daily drivers')
  // No redundant "Featured" eyebrow over the heading, and no "The bench" over the Lab.
  await expect(page.locator('#featured')).not.toContainText(/^Featured\s*Featured/)
  await expect(page.locator('#lab')).not.toContainText('The bench')
  const lab = page.locator('#lab')
  for (const slug of ['openping', 'portfolio-rank']) {
    await expect(lab.locator(`a[href="/builds/${slug}"]`).first(), slug).toBeAttached()
    await expect(lab.locator(`img[src*="${slug}"]`).first(), `${slug} icon`).toBeAttached()
  }
  // Wren left the site on 2026-11-11 (owner): no card, no mention and no link to its old page.
  await expect(page.locator('body')).not.toContainText(/\bWren\b/)
  await expect(page.locator('a[href*="/builds/wren"], a[href*="wren.n8builds.dev"]')).toHaveCount(0)
  // Their screenshots are real files.
  for (const src of ['/builds/scribe/tour-poster.webp', '/builds/openping/landing.webp']) {
    expect((await page.request.get(src)).status(), src).toBe(200)
  }
})

for (const width of [1280, 390]) {
  test(`Featured is a card per build: the clip across it, the words and buttons under it, OpenPing first, side by side on desktop (${width}px)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/')
    const cards = page.locator('#featured article')
    await expect(cards).toHaveCount(2)
    const boxes: { top: number; bottom: number }[] = []
    for (const title of ['OpenPing', 'Portfolio Rank']) {
      const card = page.getByRole('article', { name: title })
      await card.scrollIntoViewIfNeeded()
      const [article, clip, heading, primary] = await Promise.all([
        card.locator('.reveal').first().boundingBox(),
        card.locator('[data-tour]').boundingBox(),
        card.getByRole('heading', { level: 3 }).boundingBox(),
        card.getByRole('link', { name: PRIMARY[title][0] }).boundingBox(),
      ])
      // Round 8 of 2026-11-09: no left and right rows. The clip spans the card...
      expect(clip!.width, title).toBeGreaterThan(article!.width - 40)
      // ... and the name and buttons sit under it.
      expect(heading!.y, title).toBeGreaterThan(clip!.y + clip!.height)
      expect(primary!.y, title).toBeGreaterThan(clip!.y + clip!.height)
      boxes.push(await card.evaluate((el) => {
        const r = el.getBoundingClientRect()
        return { top: r.top + window.scrollY, bottom: r.bottom + window.scrollY }
      }))
    }
    if (width >= 1024) {
      // Round 9 of 2026-11-09 (owner: the big cards were too big): side by side, the same height.
      const [a, b] = await Promise.all(['OpenPing', 'Portfolio Rank'].map((t) => page.getByRole('article', { name: t }).boundingBox()))
      expect(Math.round(a!.y)).toBe(Math.round(b!.y))
      expect(b!.x).toBeGreaterThan(a!.x + a!.width)
      expect(Math.abs(a!.height - b!.height)).toBeLessThan(1)
    } else {
      expect(boxes[1].top).toBeGreaterThanOrEqual(boxes[0].bottom)
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  })
}

test('the Lab has no tools part any more, in its own links, the navbar menu or the footer', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  // The phone's sections sheet lists the Lab's parts under its row.
  await page.locator('#now').scrollIntoViewIfNeeded()
  await page.getByTestId('home-sidebar-button').click()
  const parts = page.getByRole('dialog', { name: 'Page sections' }).locator('a[href="#featured"], a[href="#extensions"], a[href="#upcoming"]')
  await expect(parts).toHaveCount(3)
  await expect(page.locator('#template')).toHaveCount(0)
  // Neither the old Tools grid nor My tools: nothing links to them.
  await expect(page.locator('a[href="/#tools"], a[href="#tools"], a[href="/#my-tools"], a[href="#my-tools"]')).toHaveCount(0)
  await expect(page.locator('#tools, #my-tools')).toHaveCount(0)
  await expect(page.getByRole('link', { name: /^My tools/ })).toHaveCount(0)
})

test("Scribe's build page leads back to the desktop apps on /loadout; the featured builds to Featured; Solara to What's cookin'", async ({ page }) => {
  await page.goto('/builds/scribe')
  await expect(page.getByRole('link', { name: "Back to Desktop apps I've built" })).toHaveAttribute('href', '/loadout#desktop-apps')
  for (const slug of ['openping', 'portfolio-rank']) {
    await page.goto(`/builds/${slug}`)
    await expect(page.getByRole('link', { name: 'Back to Featured' })).toHaveAttribute('href', '/#featured')
  }
  // Solara is a row in What's cookin' (owner, 2026-12-30).
  await page.goto('/builds/solara')
  await expect(page.getByRole('link', { name: 'Back to What’s cookin’' })).toHaveAttribute('href', '/#upcoming')
  // release-kit isn't on the homepage: its page leads back to the /builds index.
  await page.goto('/builds/release-kit')
  await expect(page.getByRole('link', { name: 'Back to all builds' })).toHaveAttribute('href', '/builds')
})

test('Full story opens the build page: no Details dialog, and the row shows no stack or features', { tag: ['@cross-browser', '@smoke'] }, async ({ page }) => {
  await page.goto('/')
  const row = page.getByRole('article', { name: 'OpenPing' })
  const story = row.getByRole('link', { name: 'Full story of OpenPing', exact: true })
  await story.scrollIntoViewIfNeeded()
  await expect(story).toHaveAttribute('href', '/builds/openping')
  // No Details dialog (What's cookin's waitlist modal is the Lab's only dialog, round 7).
  await expect(page.locator('#lab dialog:not(#waitlist)')).toHaveCount(0)
  await expect(page.locator('#lab').getByRole('button', { name: /^Details/ })).toHaveCount(0)
  for (const title of ['OpenPing', 'Portfolio Rank']) {
    const article = page.getByRole('article', { name: title })
    await expect(article.getByRole('list', { name: `What ${title} does` })).toHaveCount(0)
    await expect(article.getByRole('list', { name: `${title} is built with` })).toHaveCount(0)
    await expect(article.getByRole('button', { name: 'Frontend' })).toHaveCount(0)
  }
  await story.click()
  await expect(page).toHaveURL(/\/builds\/openping$/)
  await expect(page.getByRole('heading', { level: 1, name: 'OpenPing' })).toBeVisible()
})

test('the Lab is headed by its flask, and says its builds are open source once, under its heading', async ({ page }) => {
  await page.goto('/')
  // Its heading carries the Lab's flask mark (percolating), beside it in a chip.
  const heading = page.locator('#lab').getByRole('heading', { level: 2, name: 'The Lab' })
  const mark = heading.locator('xpath=preceding-sibling::span[1]/*[name()="svg"]')
  await expect(mark).toBeVisible()
  await expect(mark).toHaveAttribute('aria-hidden', 'true')
  // Liquid that sways, bubbles rising through it, and one escaping up the neck.
  await expect(mark.locator('.flask-liquid')).toHaveCount(1)
  await expect(mark.locator('.flask-rise')).toHaveCount(5)
  await expect(mark.locator('.flask-escape')).toHaveCount(1)
  const [h, m] = await Promise.all([heading.boundingBox(), mark.boundingBox()])
  expect(Math.abs(h!.y + h!.height / 2 - (m!.y + m!.height / 2))).toBeLessThan(4)
  // The claims every build shares sit once, under "The Lab" (owner, 2026-11-09), on one line from 1024px.
  const checks = page.locator('#lab').getByRole('list', { name: 'Open source' })
  await expect(checks).toHaveCount(1)
  await expect(checks.getByRole('listitem')).toHaveText(['Public on GitHub', 'MIT-licensed', 'Star, fork or open an issue'])
  const [headingBox, checksBox] = await Promise.all([heading.boundingBox(), checks.boundingBox()])
  expect(checksBox!.y).toBeGreaterThan(headingBox!.y + headingBox!.height)
  expect(checksBox!.y).toBeLessThan((await page.locator('#featured').boundingBox())!.y)
  if ((page.viewportSize()?.width ?? 0) >= 1024) {
    const tops = await checks.getByRole('listitem').evaluateAll((items) => new Set(items.map((li) => Math.round(li.getBoundingClientRect().top))).size)
    expect(tops).toBe(1)
  }
  for (const generic of ['No telemetry', 'No account to start', 'A vote takes five seconds', 'Free tools, no sign-up']) {
    await expect(page.locator('#lab').getByText(generic, { exact: true })).toHaveCount(0)
  }
})

test("Portfolio Rank is featured in Solara's place, with its credits on its page and its entries in the /builds index", async ({ page }) => {
  // The owner, 2026-12-30: Portfolio Rank "should be in featured", Solara is "in whats cookin".
  await page.goto('/')
  await expect(page.locator('#featured').getByRole('article', { name: 'Portfolio Rank' })).toHaveCount(1)
  await expect(page.locator('#featured')).not.toContainText('Solara')
  await expect(page.locator('#upcoming').getByRole('link', { name: 'Solara landing page (opens in a new tab)' })).toHaveAttribute('href', 'https://solara-uv.web.app')

  // The build page: its main action, the invitation to add a portfolio, and
  // credits for the list and the tweet that started it.
  await page.goto('/builds/portfolio-rank')
  await expect(page.locator('main header').getByRole('link', { name: /^Vote in a face-off/ })).toHaveAttribute('href', 'https://portfoliorank.dev/play')
  await expect(page.getByRole('heading', { name: 'Vote, or add your portfolio' })).toBeVisible()
  // Its own page for adding a portfolio: not the same door as the live site.
  await expect(page.getByRole('link', { name: /Add yours on Portfolio Rank/ })).toHaveAttribute('href', 'https://portfoliorank.dev/add')
  const credits = page.getByRole('region', { name: 'Credits' })
  await expect(credits.getByRole('link', { name: 'Emma Bostian, developer-portfolios' })).toHaveAttribute(
    'href',
    'https://github.com/emmabostian/developer-portfolios',
  )
  await expect(credits.getByRole('link', { name: 'Ali Spittel' })).toHaveAttribute('href', /twitter\.com\/ASpittel\/status\/1171604728951779328/)

  // Still in the build log, whose entries link its page.
  await page.goto('/builds?build=portfolio-rank')
  await expect(page.locator('#activity li[data-build="portfolio-rank"] a').first()).toHaveAttribute('href', '/builds/portfolio-rank')

  // Builds without credits show none.
  await page.goto('/builds/scribe')
  await expect(page.getByRole('region', { name: 'Credits' })).toHaveCount(0)
})

test('every row and its build page lead with the same one action, to the live thing', async ({ page, isMobile }) => {
  // Scribe offers the visitor's OS: Windows here (Desktop Safari's user agent says Mac).
  if (!isMobile) await page.addInitScript(asWindows)
  for (const title of ROWS) {
    const row = await rowOf(page, title)
    const [label, href] = PRIMARY[title]
    await expect(row.getByRole('link', { name: label }), title).toHaveAttribute('href', href)
  }
  // The two the owner uses every day say so.
  await expect(page.locator('#lab')).toContainText('from your own Cloudflare account. I check it every day.')
  await expect(await rowOf(page, 'Scribe')).toContainText('I dictate with Scribe every day')
  for (const title of ROWS) {
    await page.goto(`/builds/${SLUG[title]}`)
    const [label, href] = PRIMARY[title]
    const first = page.locator('main header').getByRole('link').first()
    await expect(first, title).toHaveAccessibleName(label)
    await expect(first, title).toHaveAttribute('href', href)
  }
  // Every door the row leaves out is on the build page: OpenPing's free tools and install guide.
  await page.goto('/builds/openping')
  const header = page.locator('main header')
  await expect(header.getByRole('link', { name: /^Try the free tools/ })).toHaveAttribute('href', 'https://openping.n8builds.dev/tools')
  await expect(header.getByRole('link', { name: /^Host your own/ })).toHaveAttribute('href', 'https://openping.n8builds.dev/install')
  // The install guide is the main action, so it isn't offered twice; the landing page is a way in of its own.
  await expect(header.getByRole('link', { name: /^Deploy your own/ })).toHaveCount(0)
  await expect(header.getByRole('link', { name: /Visit the landing page/ })).toHaveAttribute('href', 'https://openping.n8builds.dev')
  // Solara's landing page sits beside the planner.
  await page.goto('/builds/solara')
  await expect(page.locator('main header').getByRole('link', { name: /Visit the landing page/ })).toHaveAttribute('href', 'https://solara-uv.web.app')
  // A build without an invitation box shows none.
  await page.goto('/builds/tubevault')
  await expect(page.locator('#cta-heading')).toHaveCount(0)
})

test('Scribe downloads the newest installer through a stable link, from its row and its page', { tag: '@smoke' }, async ({ page, request }) => {
  // On Windows, where the download leads.
  await page.addInitScript(asWindows)
  const row = await rowOf(page, 'Scribe')
  const download = row.getByRole('link', { name: 'Download for Windows' })
  await download.scrollIntoViewIfNeeded()
  await expect(download).toHaveAttribute('href', '/download/scribe')
  await expect(download).not.toHaveAttribute('target', '_blank')
  // It says what you get, from the release itself (the fixture's v0.8.0 installer is 12,519,464 bytes).
  await expect(download).toHaveAccessibleDescription('Windows 10 and 11, 64-bit · v0.8.0 · 12 MB')
  // A download mark at the start, and the Windows logo right before the word "Windows".
  await expect(download.locator('svg')).toHaveCount(2)
  const logo = download.locator('svg').nth(1)
  expect(await logo.evaluate((svg) => svg.nextSibling?.textContent?.trim())).toBe('Windows')
  // It holds still on hover: no scale.
  await download.hover()
  await expect(download).toHaveCSS('scale', 'none')
  // The details sit close under the buttons, not beside them (on a phone the two buttons
  // stack, Download over Full story, and the details go under the pair).
  const caption = row.getByText('Windows 10 and 11, 64-bit · v0.8.0 · 12 MB')
  const story = row.getByRole('link', { name: 'Full story of Scribe' })
  const [button, other, facts] = await Promise.all([download.boundingBox(), story.boundingBox(), caption.boundingBox()])
  const buttonsEnd = Math.max(button!.y + button!.height, other!.y + other!.height)
  expect(facts!.y).toBeGreaterThanOrEqual(buttonsEnd)
  expect(facts!.y - buttonsEnd).toBeLessThan(8)

  // The link resolves to the latest release's installer (a fixed release in tests).
  const response = await request.get('/download/scribe', { maxRedirects: 0 })
  expect(response.status()).toBe(307)
  expect(response.headers().location).toMatch(/^https:\/\/github\.com\/n8watkins\/scribe\/releases\/download\/v[\d.]+\/Scribe_[\d.]+_x64-setup\.exe$/)
  expect((await request.get('/download/nothing', { maxRedirects: 0 })).status()).toBe(404)

  // The build page offers the same download and says what it fetches.
  await page.goto('/builds/scribe')
  const header = page.locator('main header')
  await expect(header.getByRole('link', { name: 'Download for Windows' })).toHaveAttribute('href', '/download/scribe')
  await expect(header.getByRole('link', { name: 'Download for Windows' })).toHaveAccessibleDescription('Windows 10 and 11, 64-bit · v0.8.0 · 12 MB')
  await expect(row.getByRole('link', { name: /Mac or Linux/ })).toHaveCount(0)
  // Scribe is Windows only (2026-12-13): no Mac or Linux download, no request link.
  await expect(header.getByRole('link', { name: /Mac or Linux/ })).toHaveCount(0)
  await expect(header.locator('a[href*="scribe-mac"], a[href*="scribe-linux"], a[href*="scribe-deb"]')).toHaveCount(0)

  // It says it is a Windows app beside the name (owner, 2026-12-13: "say windows only now").
  await expect(header.getByText('for Windows', { exact: true }).first()).toBeVisible()
})

/**
 * Scribe is Windows only (owner, 2026-12-13): its page offers the Windows
 * download to everyone, script or not, says what it is for beside the name, and
 * says plainly that Mac and Linux are paused, with no download for them.
 */
test("Scribe's build page offers only the Windows download on every system, and says Mac and Linux are paused", async ({ browser }) => {
  for (const as of [asWindows, asMac, asLinux, asPhone, null]) {
    const context = await browser.newContext({ javaScriptEnabled: as !== null })
    const page = await context.newPage()
    if (as) await page.addInitScript(as)
    await page.goto('/builds/scribe')
    const header = page.locator('main header')
    await expect(header.getByText('for Windows', { exact: true }).first()).toBeVisible()
    const main = header.getByRole('link', { name: 'Download for Windows', exact: true })
    await expect(main).toHaveAttribute('href', '/download/scribe')
    await expect(main).toHaveAccessibleDescription(/^Windows 10 and 11, 64-bit · v0\.8\.0 · 12 MB/)
    await expect(header.getByRole('link', { name: /macOS|Linux|Mac \(/ })).toHaveCount(0)
    await expect(page.locator('[data-runs]')).toContainText('Mac and LinuxPaused.')
    await context.close()
  }
})

test("Scribe's row offers the Windows download to everyone, and leads with its full story off Windows, without moving", { tag: '@cross-browser' }, async ({ browser }) => {
  // Windows only (owner, 2026-12-13).
  const look = async (as: () => unknown, name: string, platform: string) => {
    const context = await browser.newContext({ reducedMotion: 'reduce' })
    const page = await context.newPage()
    await page.addInitScript(as)
    const row = await rowOf(page, 'Scribe')
    // The row is served as Windows and learns the visitor's system once the page's script runs:
    // wait for that, or a slow browser is read halfway (the platform still Windows, the rest not).
    await expect(row.locator('[data-scribe-platform]')).toHaveAttribute('data-scribe-platform', platform)
    const download = row.getByRole('link', { name, exact: true })
    const story = row.getByRole('link', { name: 'Full story of Scribe', exact: true })
    await download.scrollIntoViewIfNeeded()
    const solid = async (el: Locator) => el.evaluate((e) => getComputedStyle(e).backgroundImage !== 'none')
    const result = {
      platform: await row.locator('[data-scribe-platform]').getAttribute('data-scribe-platform'),
      href: await download.getAttribute('href'),
      download: await solid(download),
      story: await solid(story),
      note: (await row.locator('#scribe-download-note').innerText()).replace(/\s+/g, ' '),
      boxes: await Promise.all([download, story].map(async (el) => {
        const { width, height } = (await el.boundingBox())!
        return { width: Math.round(width), height: Math.round(height) }
      })),
    }
    await context.close()
    return result
  }
  const win = await look(asWindows, 'Download for Windows', 'windows')
  expect(win).toMatchObject({ platform: 'windows', href: '/download/scribe', download: true, story: false, note: 'Windows 10 and 11, 64-bit · v0.8.0 · 12 MB' })
  const note = 'Scribe is a desktop app for Windows.'
  const mac = await look(asMac, 'Download for Windows', 'mac')
  expect(mac).toMatchObject({ platform: 'mac', href: '/download/scribe', download: false, story: true, note })
  const linux = await look(asLinux, 'Download for Windows', 'linux')
  expect(linux).toMatchObject({ platform: 'linux', href: '/download/scribe', download: false, story: true, note })
  const phone = await look(asPhone, 'Download for Windows', 'other')
  expect(phone).toMatchObject({ platform: 'other', href: '/download/scribe', download: false, story: true, note })
  // Only colours and words change: the buttons keep their size.
  for (const other of [mac, linux, phone]) expect(other.boxes).toEqual(win.boxes)
})

test("each row's primary action is in its product's colour", async ({ page }) => {
  // Scribe's download leads (in its colour) on Windows.
  await page.addInitScript(asWindows)
  const colours: string[] = []
  for (const title of ROWS) {
    const row = await rowOf(page, title)
    const primary = row.getByRole('link', { name: PRIMARY[title][0] })
    colours.push(await primary.evaluate((el) => getComputedStyle(el).backgroundImage + getComputedStyle(el).backgroundColor))
  }
  expect(new Set(colours).size).toBe(ROWS.length)
})

test('the homepage no longer carries the "Hiring?" portfolio ad below the games ad (2026-12-12)', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('region', { name: 'The developer behind the build' })).toHaveCount(0)
  await expect(page.locator('#portfolio-ad-heading')).toHaveCount(0)
})

test('each row names its own Full story, Star and GitHub controls for screen readers', async ({ page }) => {
  // Rows with controls all named "Full story" (or "GitHub") are
  // indistinguishable in a screen reader's list of links.
  for (const title of ROWS) {
    await rowOf(page, title)
    await expect(page.getByRole('link', { name: `Full story of ${title}`, exact: true })).toHaveCount(1)
    const star = page.getByRole('link', { name: `Star ${title} on GitHub (opens in a new tab)`, exact: true })
    await expect(star).toHaveCount(1)
    // Starring happens on the repo's page.
    await expect(star).toHaveAttribute('href', `https://github.com/n8watkins/${REPO[title]}`)
    await expect(page.getByRole('link', { name: `${title} on GitHub (opens in a new tab)`, exact: true })).toHaveCount(1)
  }
})

test('each row has one primary action, then Full story, then Star | GitHub, and no two go to the same place', { tag: '@cross-browser' }, async ({ page, isMobile }) => {
  // Scribe offers the visitor's OS: Windows here (Desktop Safari's user agent says Mac).
  if (!isMobile) await page.addInitScript(asWindows)
  for (const title of ROWS) {
    const row = await rowOf(page, title)
    const [primary, story, repo] = controls(row, title)
    // Scribe's row is served as Windows and reorders once the page's script has read the
    // visitor's system: wait for that, or a slow phone browser is read in the served order.
    if (title === 'Scribe') await expect(row.locator('[data-scribe-platform]')).toHaveAttribute('data-scribe-platform', isMobile ? 'other' : 'windows')
    await primary.scrollIntoViewIfNeeded()
    // Exactly these links: the primary, Full story, and the repo twice (Star and GitHub).
    // On a phone Scribe's Full story leads, its Windows download second (ScribeActions, 2026-11-09).
    const lead = title === 'Scribe' && isMobile ? [`/builds/${SLUG[title]}`, PRIMARY[title][1]] : [PRIMARY[title][1], `/builds/${SLUG[title]}`]
    const hrefs = await row.locator('a').evaluateAll((links) => links.map((a) => a.getAttribute('href')))
    expect(hrefs, title).toEqual([...lead, `https://github.com/n8watkins/${REPO[title]}`, `https://github.com/n8watkins/${REPO[title]}`])
    // In that order on screen: one line, or the primary on its own line and the other two under it.
    const [p, f, r] = await Promise.all([primary, story, repo].map((el) => el.boundingBox()))
    if (title === 'Scribe' && isMobile) {
      // Full story first, then the download (side by side or stacked), Star | GitHub under them.
      expect(f!.x < p!.x || f!.y < p!.y, 'Scribe on a phone: Full story, then the download').toBe(true)
      expect(r!.y, 'Scribe: Star | GitHub under them').toBeGreaterThan(Math.max(p!.y + p!.height, f!.y + f!.height) - 1)
    } else if (title === 'Scribe') {
      // Scribe's download and Full story side by side (ScribeActions, 2026-11-09), Star | GitHub under them.
      expect(p!.x < f!.x && Math.round(p!.y) === Math.round(f!.y), 'Scribe: download, then Full story').toBe(true)
      expect(r!.y, 'Scribe: Star | GitHub under them').toBeGreaterThan(f!.y + f!.height - 1)
    } else if (Math.round(p!.y) === Math.round(f!.y)) {
      expect(p!.x < f!.x && f!.x < r!.x, `${title}: primary, Full story, Star | GitHub`).toBe(true)
      expect(Math.round(f!.y), title).toBe(Math.round(r!.y))
    } else {
      expect(f!.y, `${title}: Full story under the primary`).toBeGreaterThan(p!.y + p!.height - 1)
      expect(Math.round(f!.y), `${title}: Full story and Star | GitHub share a line`).toBe(Math.round(r!.y))
      expect(f!.x < r!.x, title).toBe(true)
      // The primary spans the two under it.
      expect(Math.abs(p!.x - f!.x), title).toBeLessThan(2)
      expect(Math.abs(p!.x + p!.width - (r!.x + r!.width)), title).toBeLessThan(2)
    }
  }
})

// One test per row (each opens its page once and walks every width on it): all the rows in
// one test were rows times widths of relayouts, which ran WebKit past even 90s under a full
// parallel run. Per row the work is a quarter of that, and the rows run in parallel. Each
// relayout in WebKit can take seconds on a busy machine, so a row keeps a generous timeout too.
for (const title of ROWS) {
  test(`${title}'s buttons fit their column, with one-line labels, at every width`, { tag: '@cross-browser' }, async ({ page, isMobile }) => {
    test.skip(isMobile, 'phones set their own width; the desktop projects walk the widths')
    test.setTimeout(90_000)
    // Scribe offers the visitor's OS: Windows here (Desktop Safari's user agent says Mac).
    await page.addInitScript(asWindows)
    const row = await rowOf(page, title)
    for (const width of [1920, 1440, 1366, 1280, 1100, 1040, 1024, 820, 768, 390, 320]) {
      await page.setViewportSize({ width, height: 900 })
      const [primary, story, repo] = controls(row, title)
      await primary.scrollIntoViewIfNeeded()
      const text = row.getByRole('heading', { level: 3 }).locator('xpath=ancestor::div[contains(@class,"md:w-1/2") or @data-featured-text][1]')
      const [p, f, r, t] = await Promise.all([primary, story, repo, text].map((el) => el.boundingBox()))
      const at = `${title} at ${width}px`
      for (const [name, box] of [['primary', p], ['Full story', f], ['Star | GitHub', r]] as const) {
        expect(box!.height, `${at}: the ${name} label is on one line`).toBeLessThan(42)
        expect(box!.x, `${at}: the ${name} starts inside the column`).toBeGreaterThanOrEqual(t!.x - 0.5)
        expect(box!.x + box!.width, `${at}: the ${name} ends inside the column`).toBeLessThanOrEqual(t!.x + t!.width + 0.5)
      }
      // They keep an 8px gap and never touch.
      if (Math.round(p!.y) === Math.round(f!.y)) expect(f!.x - (p!.x + p!.width), at).toBeCloseTo(8, 0)
      // Scribe's Star | GitHub has a line of its own under its two buttons (ScribeActions).
      if (title !== 'Scribe') expect(r!.x - (f!.x + f!.width), at).toBeCloseTo(8, 0)
      // No label is cut off inside its button.
      const clipped = await Promise.all(
        [primary, story, repo.getByRole('link').first(), repo.getByRole('link').last()].map((el) => el.evaluate((e) => e.scrollWidth > e.clientWidth + 1)),
      )
      expect(clipped, `${at}: nothing clipped`).toEqual([false, false, false, false])
    }
  })
}

test('the rows and the extensions share one Star | GitHub control, its star showing the live count', async ({ page }) => {
  const expectControl = async (control: import('@playwright/test').Locator) => {
    const [star, github] = await control.getByRole('link').all()
    // The star half: the star and a count, no "Star" on screen; its name says it all.
    await expect(star).toHaveAccessibleName(/^Star .+ on GitHub \(opens in a new tab\)$/)
    await expect(star.getByText('Star', { exact: true })).toHaveCount(0)
    await expect(star.locator('svg')).toBeVisible()
    await expect(github).toHaveAccessibleName(/^.+ on GitHub \(opens in a new tab\)$/)
    await expect(github).toContainText('GitHub')
    expect(await star.getAttribute('href')).toBe(await github.getAttribute('href'))
    // The Lab rows add their own tightening where their columns are narrow (lab-tight:*).
    const looks = async (el: import('@playwright/test').Locator) =>
      (await el.getAttribute('class'))!
        .split(/\s+/)
        .filter((c) => c && !c.startsWith('lab-tight:'))
        .join(' ')
    return Promise.all([looks(star), looks(github)])
  }
  // Scribe's row, on /loadout: the count comes from GitHub (the test fixture gives Scribe 1,234 stars).
  const scribe = (await rowOf(page, 'Scribe')).getByRole('group', { name: 'Scribe on GitHub' })
  const rowClasses = await expectControl(scribe)
  await expect(scribe.getByRole('link').first()).toHaveText(/1\.2k/)
  // A Chrome extension, in the homepage Lab.
  await page.goto('/')
  const piper = page.locator('#extensions').getByRole('group', { name: /on GitHub$/ }).filter({ visible: true }).first()
  await piper.scrollIntoViewIfNeeded()
  // The same control in both places.
  expect(await expectControl(piper)).toEqual(rowClasses)
  // The fixture gives VoiceDock 48 stars (so the tab stars show a count too).
  await expect(piper.getByRole('link').first()).toHaveText(/48/)
})

/**
 * Round 7 of 2026-11-09 (owner): every featured row shows its product in use, a
 * short muted clip (Scribe's tour; OpenPing's and Portfolio Rank's usage
 * clips), not screenshots.
 */
test.describe('featured clips, with motion', () => {
  test.use({ contextOptions: { reducedMotion: 'no-preference' } })

  test('each featured row plays a clip of its product in use, not screenshots', async ({ page, isMobile }) => {
  await page.goto('/')
  for (const [title, src] of [
    ['Scribe', '/builds/scribe/tour'],
    ['OpenPing', '/builds/openping/clip'],
    ['Portfolio Rank', '/builds/portfolio-rank/clip'],
  ] as const) {
    const row = await rowOf(page, title)
    const video = row.locator('[data-tour] video')
    await video.scrollIntoViewIfNeeded()
    // Featured's clips take turns (round 9): the second plays once it has the turn, here by pointing
    // at it, or on a phone (no pointer to hover with) by tapping its play button.
    if (title === 'Portfolio Rank') {
      if (isMobile) await row.getByRole('button', { name: 'Play the Portfolio Rank clip' }).tap()
      else await row.hover()
    }
    await expect(row.getByRole('group', { name: `${title} screenshots` })).toHaveCount(0)
    await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.currentSrc), { message: title }).toContain(src)
    await expect.poll(() => video.evaluate((v: HTMLVideoElement) => !v.paused && v.currentTime > 0), { message: title }).toBe(true)
  }
  })

  /**
   * Round 9 of 2026-11-09 (owner): two clips moving at once is too much, so only
   * one of Featured's plays. Round 12: they alternate by themselves, forever: one
   * plays through, then the other, a bar under the playing one filling as it
   * plays. Pointing at (or focusing, or tapping the play button of) a card makes
   * its clip the playing one, and the round goes on from there.
   */
  test("Featured's clips alternate by themselves, a bar under the playing one; pointing at one makes it play", { tag: '@cross-browser' }, async ({ page, isMobile }) => {
    test.setTimeout(60_000)
    await page.setViewportSize(isMobile ? page.viewportSize()! : { width: 1280, height: 900 })
    await page.goto('/')
    const featured = page.locator('#featured')
    await featured.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
    const openping = page.getByRole('article', { name: 'OpenPing' })
    const rank = page.getByRole('article', { name: 'Portfolio Rank' })
    const video = (card: typeof openping) => card.locator('[data-tour] video')
    // What the visitor sees: its picture moving. `!paused` alone is not that: WebKit
    // reports a clip unpaused as soon as play() is called, before it has a frame.
    const moving = (card: typeof openping) =>
      video(card).evaluate(async (v: HTMLVideoElement) => {
        const from = v.currentTime
        await new Promise((r) => setTimeout(r, 250))
        return !v.paused && v.currentTime !== from
      })
    const filled = (card: typeof openping) =>
      card.locator('[data-clip-progress] span').evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).a)
    const plays = async (card: typeof openping) => {
      // Its picture moves, it shows over the poster, and its bar fills. Up to 15s: a clip's
      // first turn loads it first, which on a busy machine took WebKit over 5s to start.
      await expect.poll(() => moving(card), { timeout: 15_000 }).toBe(true)
      await expect(video(card)).toHaveCSS('opacity', '1')
      await expect.poll(() => filled(card)).toBeGreaterThan(0)
    }
    const resting = async (card: typeof openping) => {
      // Still, its video hidden so the poster frame shows, and a play button over it.
      await expect.poll(() => moving(card)).toBe(false)
      await expect(video(card)).toHaveCSS('opacity', '0')
      await expect(card.locator('[data-clip-play]')).toBeVisible()
      // And it stays still: only one clip plays at a time.
      expect(await moving(card)).toBe(false)
    }
    // Skip to the clip's last moment, so it ends now rather than in many seconds.
    const nearEnd = (card: typeof openping) =>
      card.locator('[data-tour] video').evaluate((v: HTMLVideoElement) => {
        v.currentTime = Math.max(0, v.duration - 0.3)
      })
    const name = (title: string) => `Play the ${title} clip`
    // The first plays; the second rests (on a phone, each checked once it is on screen).
    if (!isMobile) await page.mouse.move(0, 0)
    else await openping.locator('[data-tour]').evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
    await plays(openping)
    expect(await filled(rank)).toBe(0)
    if (isMobile) await rank.locator('[data-tour]').evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
    await resting(rank)
    await expect(rank.getByRole('button', { name: name('Portfolio Rank') })).toBeVisible()
    if (!isMobile) {
      // When OpenPing's clip ends, Portfolio Rank's plays; when that ends, OpenPing's again.
      await nearEnd(openping)
      await plays(rank)
      await resting(openping)
      await nearEnd(rank)
      await plays(openping)
      await resting(rank)
      // Pointing at Portfolio Rank makes it the playing one, and it stays so when the pointer leaves.
      await rank.hover()
      await plays(rank)
      await resting(openping)
      await page.mouse.move(0, 0)
      await page.waitForTimeout(500)
      expect(await moving(rank)).toBe(true)
      // Keyboard focus too: reaching its play button gives it the turn, and focus moves on
      // to its pause button, which takes the play button's place.
      await openping.getByRole('button', { name: name('OpenPing') }).focus()
      await expect(openping.getByRole('button', { name: 'Pause the OpenPing clip' })).toBeFocused()
      await plays(openping)
      await resting(rank)
    } else {
      // A tap on the play button gives it the turn, and it keeps it.
      await rank.getByRole('button', { name: name('Portfolio Rank') }).tap()
      await plays(rank)
      await openping.locator('[data-tour]').evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
      await resting(openping)
    }
  })

  /**
   * WebKit's GStreamer engine (WebKitGTK, WPE, and Playwright's WebKit on Linux) does
   * not always fire `ended` when a clip reaches its end (bugs.webkit.org 285595): the
   * clip sat on its last frame with its bar full and the other never got its turn
   * (CI run 44017599804, 2026-11-16). The turn moves on because the clip has played to
   * its end, whether or not the browser says so. Here the browser never says so.
   */
  test("a clip that reaches its end hands the turn on even when the browser never fires 'ended'", { tag: '@cross-browser' }, async ({ page, isMobile }) => {
    test.skip(isMobile, 'The round is the same on a phone; the desktop layout shows both cards at once.')
    // Swallow every `ended` before the page sees it (capture at the window runs first).
    await page.addInitScript(() => window.addEventListener('ended', (e) => e.stopImmediatePropagation(), true))
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.goto('/')
    await page.locator('#featured').evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
    await page.mouse.move(0, 0)
    const openping = page.getByRole('article', { name: 'OpenPing' })
    const rank = page.getByRole('article', { name: 'Portfolio Rank' })
    const turn = (card: typeof openping) => card.locator('[data-clip-slot]')
    const video = (card: typeof openping) => card.locator('[data-tour] video')
    await expect(turn(openping)).toHaveAttribute('data-clip-turn', '')
    // Once it is really playing, skip to its last moment.
    await expect.poll(() => video(openping).evaluate((v: HTMLVideoElement) => !v.paused && v.currentTime > 0 && v.duration > 0), { timeout: 15_000 }).toBe(true)
    await video(openping).evaluate((v: HTMLVideoElement) => {
      v.currentTime = Math.max(0, v.duration - 0.3)
    })
    // It plays out, and Portfolio Rank takes the turn, though no `ended` reached the page.
    await expect(turn(rank)).toHaveAttribute('data-clip-turn', '', { timeout: 10_000 })
    await expect(turn(openping)).not.toHaveAttribute('data-clip-turn')
    await expect.poll(() => video(rank).evaluate((v: HTMLVideoElement) => !v.paused && v.currentTime > 0), { timeout: 15_000 }).toBe(true)
  })

  /**
   * The bar under each clip used to appear only once the page had hydrated: Featured
   * grew by its 14px a few seconds in on a busy machine, and everything under it
   * jumped (the AI kit's music toggle moved under the pointer as it was pressed,
   * and the press was lost: dino-music.spec.ts in Firefox, 2026-11-18). Its place
   * is in the server's HTML now, so the page keeps its layout as it comes to life.
   */
  test('Featured is as tall as the server sent it once the page has hydrated: the clip bars have their place from the start', { tag: '@cross-browser' }, async ({
    page,
  }) => {
    const featuredHeight = async (p: Page) => {
      await p.evaluate(() => document.fonts.ready)
      return p.locator('#featured').evaluate((el) => el.getBoundingClientRect().height)
    }
    // As the server sent it, what a visitor sees before the page hydrates: the
    // page's scripts never load. (Not javaScriptEnabled: false, under which
    // Firefox can't evaluate anything in the page to measure it.)
    const server = await page.context().newPage()
    await server.route('**/_next/static/**/*.js', (route) => route.abort())
    await server.goto('/')
    const before = await featuredHeight(server)
    await server.close()
    // Hydrated: the resting clip's play button is there (it renders only then).
    await page.goto('/')
    await expect(page.locator('#featured [data-clip-play]')).toHaveCount(1, { timeout: 15_000 })
    expect(await featuredHeight(page)).toBe(before)
  })
})

test("the row's stack and features moved to the build page", async ({ page }) => {
  for (const [title, tech, feature] of [
    // A feature is a short title with its detail beside it (2026-12-10).
    ['Scribe', 'whisper.cpp', 'Works in any app'],
    ['OpenPing', 'Hono', 'Schedule-aware'],
    ['Portfolio Rank', 'NextAuth', '3,000+ portfolios'],
  ]) {
    await page.goto(`/builds/${SLUG[title]}`)
    const how = page.getByRole('region', { name: "How it's built" })
    for (const tab of await how.getByRole('tab').all()) {
      await tab.click()
      if (await how.getByRole('tabpanel').getByText(tech).count()) break
    }
    // Scribe's page lists its whole stack at once, with no tabs.
    const stack = title === 'Scribe' ? how.locator('[data-stack-row]') : how.getByRole('tabpanel')
    await expect(stack.getByText(tech).first()).toBeVisible()
    await expect(page.getByRole('region', { name: `What ${title} does` }).getByText(feature, { exact: true }).filter({ visible: true }).first()).toBeVisible()
  }
})

test.describe('the Lab rows on a 320px phone', () => {
  test.use({ viewport: { width: 320, height: 700 } })
  test('nothing spills sideways: the primary takes its own line, Full story and Star | GitHub the next', { tag: '@cross-browser' }, async ({ page }) => {
    // OpenPing's row: the primary on its own line, Full story and Star | GitHub sharing the next.
    const open = await rowOf(page, 'OpenPing')
    await open.scrollIntoViewIfNeeded()
    const [p, f, r] = await Promise.all(controls(open, 'OpenPing').map((el) => el.boundingBox()))
    expect(f!.y).toBeGreaterThan(p!.y + p!.height - 1)
    expect(Math.round(f!.y)).toBe(Math.round(r!.y))
    // Scribe's row (on /loadout), the one with the longest download caption: its two buttons
    // stack (ScribeActions), Star | GitHub under them.
    await page.addInitScript(asWindows)
    const row = await rowOf(page, 'Scribe')
    await row.scrollIntoViewIfNeeded()
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
    const [d, s, g] = await Promise.all(controls(row, 'Scribe').map((el) => el.boundingBox()))
    expect(s!.y).toBeGreaterThan(d!.y + d!.height - 1)
    expect(g!.y).toBeGreaterThan(s!.y + s!.height - 1)
    // The download caption stays inside the column.
    const caption = row.locator('#scribe-download-note')
    const box = (await caption.boundingBox())!
    expect(box.x + box.width).toBeLessThanOrEqual(320)
  })
})

/**
 * The Lab's intro (2026-11-08): just the flask chip and "The Lab". No "Check
 * out" eyebrow, subtitle, checked points or pill nav; the desktop rail lists
 * the parts.
 */
test('the Lab opens with just its flask and title', { tag: '@cross-browser' }, async ({ page }) => {
  await page.goto('/')
  const lab = page.locator('#lab')
  await expect(lab.getByRole('heading', { level: 2 })).toHaveText('The Lab')
  await expect(lab.getByRole('heading', { level: 2 }).locator('xpath=..').locator('.flask')).toBeVisible()
  await expect(lab.getByText('Check out', { exact: true })).toHaveCount(0)
  await expect(lab).not.toContainText("What I've built and still use")
  await expect(page.getByRole('navigation', { name: 'Lab sections' })).toHaveCount(0)
})
