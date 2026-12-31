import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { readFileSync } from 'node:fs'
import ts from 'typescript'
import { test, expect, type APIRequestContext, type Page } from '@playwright/test'
import { PortableTextRenderer } from '@/components/blog/portable-text'

/**
 * The post page layout: contents rail (1024px and up), subscribe rail (1280px
 * and up), inline contents on a phone, copy-link on headings, and the
 * previous and next pager.
 */

async function postSlugs(request: APIRequestContext): Promise<string[]> {
  const html = await (await request.get('/blog')).text()
  const slugs = [...new Set([...html.matchAll(/href="\/blog\/([a-z0-9-]+)"/g)].map((m) => m[1]))]
  expect(slugs.length, 'blog index links to at least one post').toBeGreaterThan(0)
  return slugs
}

/** The first post whose body has headings, so the contents list is there. */
async function slugWithHeadings(request: APIRequestContext): Promise<string> {
  for (const slug of await postSlugs(request)) {
    const html = await (await request.get(`/blog/${slug}`)).text()
    if (/aria-label="On this page"/.test(html)) return slug
  }
  test.skip(true, 'no post has two or more headings')
  return ''
}

/**
 * Opens a post with a viewport whose breakpoint width is `width`. WebKit on Linux has classic
 * scrollbars that take about 8px, and its media queries see the width without them, so a 1280px
 * window matches only (min-width: 1279px) and the xl rail stays hidden. The page is opened,
 * the scrollbar measured, and the window widened by that much (0 where scrollbars overlay).
 */
async function openPostAtBreakpoint(page: Page, slug: string, width: number, height = 900) {
  await page.setViewportSize({ width, height })
  await page.goto(`/blog/${slug}`)
  const scrollbar = await page.evaluate(() => window.innerWidth - document.documentElement.clientWidth)
  if (scrollbar > 0) await page.setViewportSize({ width: width + scrollbar, height })
}

test('the old preview address is gone and posts are indexable', async ({ request }) => {
  const [slug] = await postSlugs(request)
  expect((await request.get(`/blog/preview-layout/${slug}`)).status()).toBe(404)
  const html = await (await request.get(`/blog/${slug}`)).text()
  expect(html).not.toMatch(/<meta name="robots" content="noindex/)
  expect(html).not.toContain('Layout preview')
})

test('the contents list jumps to a section and follows the reader', async ({ page, request }) => {
  const slug = await slugWithHeadings(request)
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto(`/blog/${slug}`)
  const rail = page.locator('aside nav[aria-label="On this page"]')
  const links = rail.getByRole('link')
  expect(await links.count()).toBeGreaterThanOrEqual(2)

  const last = links.last()
  const id = (await last.getAttribute('href'))!.slice(1)
  await last.click()
  await expect(page).toHaveURL(new RegExp(`#${id}$`))
  await expect(page.locator(`[id="${id}"]`)).toBeInViewport()
  await expect(last).toHaveAttribute('aria-current', 'location')

  // The contents rail sits beside the post, not over it.
  const box = await page.locator('#post-article').boundingBox()
  const railBox = await rail.boundingBox()
  expect(railBox!.x + railBox!.width).toBeLessThanOrEqual(box!.x)
})

test('from 1280px the subscribe rail sits right of the post; at 1024px it is hidden', async ({ page, request }) => {
  const [slug] = await postSlugs(request)
  await openPostAtBreakpoint(page, slug, 1280)
  const rail = page.getByRole('complementary', { name: 'Subscribe and follow' })
  await expect(rail).toBeVisible()
  const box = await page.locator('#post-article').boundingBox()
  const railBox = await rail.boundingBox()
  expect(railBox!.x).toBeGreaterThanOrEqual(box!.x + box!.width)
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0)

  await page.setViewportSize({ width: 1024, height: 800 })
  await expect(rail).toBeHidden()
})

test('the subscribe rail holds the newsletter card only while the newsletter is on', async ({ page, context, baseURL, request }) => {
  const [slug] = await postSlugs(request)
  const rail = page.getByRole('complementary', { name: 'Subscribe and follow' })
  const follow = rail.getByRole('region', { name: 'Follow on X' })

  // Off (the default): the rail is the Follow on X card alone, with no empty box or gap above it.
  await openPostAtBreakpoint(page, slug, 1280)
  await expect(rail).toBeVisible()
  await expect(follow).toBeVisible()
  await expect(page.locator('[data-newsletter]')).toHaveCount(0)
  const first = await rail.boundingBox()
  const card = await follow.boundingBox()
  expect(card!.y - first!.y).toBeLessThanOrEqual(8)

  // On: the newsletter card leads the rail, above Follow on X, and ends the post as well.
  await context.addCookies([{ name: 'n8-newsletter-test', value: 'on', url: baseURL! }])
  await openPostAtBreakpoint(page, slug, 1280)
  const signup = rail.locator('[data-newsletter="rail"]')
  await expect(signup).toBeVisible()
  await expect(page.locator('[data-newsletter="post"]')).toHaveCount(1)
  const s = await signup.boundingBox()
  const f = await follow.boundingBox()
  expect(s!.y + s!.height).toBeLessThanOrEqual(f!.y)
  expect(s!.width).toBeLessThanOrEqual(16 * 16 + 1)
})

test('the pager links to the neighbouring notes under /blog', async ({ page, request }) => {
  const slugs = await postSlugs(request)
  test.skip(slugs.length < 2, 'needs two posts')
  let found = false
  for (const slug of slugs) {
    await page.goto(`/blog/${slug}`)
    const pager = page.getByRole('navigation', { name: 'More notes in order' })
    if (!(await pager.count())) continue
    found = true
    const hrefs = await pager.getByRole('link').evaluateAll((els) => els.map((e) => e.getAttribute('href')))
    expect(hrefs.length).toBeGreaterThan(0)
    for (const href of hrefs) expect(href).toMatch(/^\/blog\/[a-z0-9-]+$/)
    await pager.getByRole('link').first().click()
    await expect(page).toHaveURL(new RegExp(`${hrefs[0]}$`))
    break
  }
  expect(found, 'some post has a previous or next note').toBe(true)
})

test('a heading has a copy-link button that says Copied', async ({ page, request, context, browserName }) => {
  const slug = await slugWithHeadings(request)
  if (browserName === 'chromium') await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto(`/blog/${slug}`)
  const button = page.locator('article h2 button, article h3 button').first()
  await button.scrollIntoViewIfNeeded()
  await button.focus()
  await button.press('Enter')
  await expect(button).toContainText('Copied')
  await expect(button).not.toContainText('Copied', { timeout: 5000 })
})

test('on a phone: no rails, the contents list starts closed, nothing scrolls sideways', async ({ page, request }) => {
  const slug = await slugWithHeadings(request)
  await page.setViewportSize({ width: 360, height: 740 })
  await page.goto(`/blog/${slug}`)
  await expect(page.locator('aside nav[aria-label="On this page"]')).toBeHidden()
  await expect(page.getByRole('complementary', { name: 'Subscribe and follow' })).toBeHidden()
  const disclosure = page.locator('details', { has: page.getByText('On this page') })
  await expect(disclosure).toBeVisible()
  expect(await disclosure.evaluate((el) => (el as HTMLDetailsElement).open)).toBe(false)
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0)
  // The Follow on X card ends the post, after the subscribe block.
  await expect(page.getByRole('region', { name: 'Follow on X' }).filter({ visible: true })).toHaveCount(1)
})

/*
 * Post body layout options. The real posts have no phone versions or display
 * widths yet, so the image tests render fixture blocks with the real renderer
 * and inject them into a real post page (its stylesheet, its fonts), with the
 * fixture pictures answered by page.route.
 */
const FIXTURE_CDN = 'https://cdn.sanity.io/images/fixture/p/'

function fixtureSvg(w: number, h: number, label: string) {
  // An animated picture: a red bar that crosses it in 20s and stays at the end.
  if (label.startsWith('anim'))
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="100%" height="100%" fill="#1e293b"/><rect width="${w / 10}" height="${h}" fill="#ff0000"><animate attributeName="x" from="0" to="${w - w / 10}" dur="20s" fill="freeze"/></rect></svg>`
  // Its still version: the finished frame, with a green bar at the end.
  if (label.startsWith('still'))
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="100%" height="100%" fill="#1e293b"/><rect x="${w - w / 10}" width="${w / 10}" height="${h}" fill="#00ff00"/></svg>`
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="100%" height="100%" fill="#1e293b"/><text x="20" y="40" fill="#fff" font-size="32">${label}</text></svg>`
}

async function injectFixture(page: Page, blocks: unknown[], width?: number) {
  const requested: string[] = []
  // Let React hydrate first: it would drop nodes added to its tree before that.
  await page.waitForLoadState('networkidle')
  await page.route(`${FIXTURE_CDN}**`, (route) => {
    const url = route.request().url()
    requested.push(url)
    const m = /([a-z]+)-(\d+)x(\d+)\.svg/.exec(url)!
    return route.fulfill({ contentType: 'image/svg+xml', body: fixtureSvg(Number(m[2]), Number(m[3]), m[1]) })
  })
  const html = renderToStaticMarkup(createElement(PortableTextRenderer, { value: blocks }))
  await page.evaluate(
    ({ html, width }) => {
      const host = document.createElement('div')
      host.id = 'fixture'
      if (width) host.style.width = `${width}px`
      host.innerHTML = html
      document.querySelector('#post-article')!.prepend(host)
    },
    { html, width },
  )
  return requested
}

const wideBlock = {
  _type: 'image',
  _key: 'w',
  url: `${FIXTURE_CDN}wide-2000x800.svg`,
  width: 2000,
  height: 800,
  alt: 'Wide diagram',
  caption: 'Shared caption',
  mobileUrl: `${FIXTURE_CDN}tall-800x1000.svg`,
  mobileWidth: 800,
  mobileHeight: 1000,
}

test('an image with a phone version shows only that picture below 640px', async ({ page, request }) => {
  const [slug] = await postSlugs(request)
  await page.setViewportSize({ width: 390, height: 800 })
  await page.goto(`/blog/${slug}`)
  const requested = await injectFixture(page, [wideBlock])
  const img = page.locator('#fixture img')
  await img.scrollIntoViewIfNeeded()
  await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0)).toBe(true)
  expect(await img.evaluate((el: HTMLImageElement) => el.currentSrc)).toContain('tall-800x1000.svg')
  // One picture downloaded, and its box has the phone image's own ratio (800x1000).
  expect(requested.filter((u) => u.includes('wide-')).length).toBe(0)
  const box = (await img.boundingBox())!
  expect(box.height / box.width).toBeCloseTo(1000 / 800, 1)
  await expect(page.locator('#fixture figcaption')).toHaveText('Shared caption')
  await expect(img).toHaveAttribute('alt', 'Wide diagram')
})

test('an image with a phone version shows the main picture from 640px', async ({ page, request }) => {
  const [slug] = await postSlugs(request)
  await openPostAtBreakpoint(page, slug, 640, 800)
  const requested = await injectFixture(page, [wideBlock])
  const img = page.locator('#fixture img')
  await img.scrollIntoViewIfNeeded()
  await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0)).toBe(true)
  expect(await img.evaluate((el: HTMLImageElement) => el.currentSrc)).toContain('wide-2000x800.svg')
  expect(requested.filter((u) => u.includes('tall-')).length).toBe(0)
  const box = (await img.boundingBox())!
  expect(box.width / box.height).toBeCloseTo(2000 / 800, 1)
})

test('a narrow image is 520px and centered from 640px, and fills the column on a phone', async ({ page, request }) => {
  const [slug] = await postSlugs(request)
  const narrow = { _type: 'image', _key: 'n', url: `${FIXTURE_CDN}wide-1000x800.svg`, width: 1000, height: 800, alt: 'Narrow', displayWidth: 'narrow' }
  const full = { ...narrow, _key: 'p', displayWidth: undefined }
  await page.setViewportSize({ width: 1024, height: 900 })
  await page.goto(`/blog/${slug}`)
  await injectFixture(page, [narrow, full])
  const column = (await page.locator('#fixture').boundingBox())!
  const [n, f] = await Promise.all([page.locator('#fixture figure').nth(0).boundingBox(), page.locator('#fixture figure').nth(1).boundingBox()])
  expect(n!.width).toBeCloseTo(520, 0)
  expect(f!.width).toBeCloseTo(column.width, 0)
  expect(n!.x + n!.width / 2).toBeCloseTo(column.x + column.width / 2, 0)

  await page.setViewportSize({ width: 390, height: 800 })
  const phone = await page.locator('#fixture figure').nth(0).boundingBox()
  const phoneColumn = (await page.locator('#fixture').boundingBox())!
  expect(phone!.width).toBeCloseTo(phoneColumn.width, 0)
})

test('a YouTube block and an X post are 550px and centered from 640px, full column on a phone', async ({ page, request }) => {
  let slug = ''
  for (const s of await postSlugs(request)) {
    const html = await (await request.get(`/blog/${s}`)).text()
    if (html.includes('youtube-nocookie') && html.includes('post-tweet')) slug = s
  }
  test.skip(!slug, 'no post has both a YouTube video and an X post')
  const embeds = '#post-article figure:has(iframe), #post-article .post-tweet'
  for (const width of [768, 1280]) {
    await page.setViewportSize({ width, height: 900 })
    await page.goto(`/blog/${slug}`)
    // The body column: the first body paragraph's box.
    const column = (await page.locator('#post-article p.mb-5.leading-relaxed').first().boundingBox())!
    const boxes = await page.locator(embeds).evaluateAll((els) => els.map((el) => el.getBoundingClientRect().toJSON()))
    expect(boxes.length).toBeGreaterThanOrEqual(2)
    for (const b of boxes) {
      expect(b.width, `width at ${width}px`).toBeLessThanOrEqual(550.5)
      expect(b.x + b.width / 2, `centered at ${width}px`).toBeCloseTo(column.x + column.width / 2, 0)
    }
  }
  await page.setViewportSize({ width: 390, height: 800 })
  await page.goto(`/blog/${slug}`)
  const tweet = (await page.locator('#post-article .post-tweet').first().boundingBox())!
  expect(tweet.width).toBeGreaterThan(390 - 60)
})

/**
 * A fixed sample of ordinary English prose, so the line length is a property of the layout
 * and the font, not of whichever post is newest. Measured in the body paragraph's own font,
 * it is long enough to average out to a typical character width.
 */
const REFERENCE_PROSE =
  'The quick way to judge a column of text is to count how many letters fit on one line. ' +
  'When the line is too short, the eye jumps back too often and the sentences feel chopped up. ' +
  'When the line is too long, the reader loses their place on the way back to the start of the next one. ' +
  'Most people read comfortably somewhere between sixty and eighty characters, which is why a good page ' +
  'keeps its body text in a narrow column even on a very wide screen, and lets the margins do the rest. ' +
  'Numbers, commas and the occasional capital letter all change the average a little, so a sample this ' +
  'long is needed before the result stops depending on which words happen to be in it.'

test('the post body text is 16px below 1280px, 18px from 1280px and 20px from 1920px, with a readable line', async ({ page, request }) => {
  const [slug] = await postSlugs(request)
  const measure = async (width: number) => {
    await openPostAtBreakpoint(page, slug, width)
    // A body paragraph's font size and line height, and how many characters of the reference
    // prose fit in its column (the column width over the sample's average character width).
    return page.locator('#post-article p.mb-5.leading-relaxed').first().evaluate((el, sample) => {
      const s = getComputedStyle(el)
      const ctx = document.createElement('canvas').getContext('2d')!
      ctx.font = `${s.fontStyle} ${s.fontWeight} ${s.fontSize} ${s.fontFamily}`
      const average = ctx.measureText(sample).width / sample.length
      return {
        fontSize: s.fontSize,
        lineHeight: parseFloat(s.lineHeight) / parseFloat(s.fontSize),
        charsPerLine: el.getBoundingClientRect().width / average,
      }
    }, REFERENCE_PROSE)
  }
  for (const [width, size] of [[1024, '16px'], [1280, '18px'], [1600, '18px'], [1920, '20px'], [2560, '20px']] as const) {
    const m = await measure(width)
    expect(m.fontSize, `font size at ${width}px`).toBe(size)
    expect(m.lineHeight).toBeCloseTo(1.625, 2)
    if (width >= 1280) {
      expect(m.charsPerLine, `characters per line at ${width}px`).toBeGreaterThan(60)
      expect(m.charsPerLine, `characters per line at ${width}px`).toBeLessThanOrEqual(88)
    }
  }
})

test('a link with a brand icon never leaves its icon at the end of a line', async ({ page, request }) => {
  const [slug] = await postSlugs(request)
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto(`/blog/${slug}`)
  const para = {
    _type: 'block',
    _key: 'p1',
    style: 'normal',
    markDefs: [{ _key: 'l1', _type: 'link', href: 'https://claude.com/x' }],
    children: [
      { _type: 'span', _key: 's0', text: 'As an experiment, Anthropic and the rest of the labs ', marks: [] },
      { _type: 'span', _key: 's1', text: 'had Claude build an operating system', marks: ['l1'] },
      { _type: 'span', _key: 's2', text: ' from an empty folder, with over a thousand subagents.', marks: [] },
    ],
  }
  await injectFixture(page, [para], 400)
  // Narrows the container one pixel at a time; at some of these widths the
  // icon falls at a line end, which is the bug (word and icon on two lines).
  const stranded = (width: number) =>
    page.evaluate((w) => {
      const host = document.querySelector<HTMLElement>('#fixture')!
      host.style.width = `${w}px`
      const a = host.querySelector('a')!
      const icon = a.querySelector('svg')!.getBoundingClientRect()
      const t = document.createTreeWalker(a.querySelector('span')!, NodeFilter.SHOW_TEXT).nextNode()!
      const at = t.textContent!.search(/\S/)
      const r = document.createRange()
      r.setStart(t, at)
      r.setEnd(t, at + 1)
      return r.getBoundingClientRect().top - icon.top > icon.height * 0.8
    }, width)
  const bad: number[] = []
  for (let w = 180; w <= 460; w++) if (await stranded(w)) bad.push(w)
  expect(bad, 'widths where the icon ends a line and its word starts the next').toEqual([])
  // One underlined span covers the whole link; the icon is an atomic box, never underlined.
  expect(await page.locator('#fixture a span.underline').count()).toBe(1)
})

test('the Follow on X button reads as a phrase: the logo matches the text and sits one space away', async ({ page, request }) => {
  const [slug] = await postSlugs(request)
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto(`/blog/${slug}`)
  const button = page.getByRole('link', { name: /Follow on X/ }).filter({ visible: true }).first()
  const box = (await button.locator('svg').boundingBox())!
  expect(box.width).toBeCloseTo(15, 0)
  expect(box.height).toBeCloseTo(15, 0)
  expect(await button.evaluate((el) => getComputedStyle(el).columnGap)).toBe('6px')
})

/*
 * A picture with a still version: still by default, animated (from its first frame, each
 * time) while in view, still again under reduced motion. The client script is the real
 * controller, loaded as is, and started on the injected markup.
 */
const stillBlock = {
  _type: 'image',
  _key: 's',
  url: `${FIXTURE_CDN}anim-400x80.svg`,
  width: 400,
  height: 80,
  alt: 'Animated diagram',
  stillUrl: `${FIXTURE_CDN}still-400x80.svg`,
  stillWidth: 400,
  stillHeight: 80,
  mobileUrl: `${FIXTURE_CDN}animphone-200x160.svg`,
  mobileWidth: 200,
  mobileHeight: 160,
  stillMobileUrl: `${FIXTURE_CDN}stillphone-200x160.svg`,
  stillMobileWidth: 200,
  stillMobileHeight: 160,
}

const controllerJs = ts.transpileModule(readFileSync('components/blog/still-image-controller.ts', 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2020 },
}).outputText

/** The fixture block with tall spacers around it, so it can be scrolled in and out of view, plus the controller. */
async function injectStill(page: Page, start = true) {
  await injectFixture(page, [stillBlock])
  await page.evaluate(() => {
    const host = document.querySelector<HTMLElement>('#fixture')!
    for (const where of ['before', 'after'] as const) {
      const spacer = document.createElement('div')
      spacer.style.height = '2500px'
      host[where](spacer)
    }
  })
  await page.addScriptTag({ type: 'module', content: `${controllerJs}\nwindow.__watch = watchStillImage` })
  await page.waitForFunction(() => '__watch' in window)
  if (start) await page.evaluate(() => document.querySelectorAll<HTMLElement>('[data-still-anim]').forEach((el) => (window as any).__watch(el)))
}

const box = (page: Page) => page.locator('#fixture [data-still-anim]')
const overlay = (page: Page) => page.locator('#fixture [data-still-overlay] img')
const stillImg = (page: Page) => page.locator('#fixture [data-still-anim] img[loading="lazy"]')
const scrollToFigure = (page: Page) => box(page).evaluate((el) => el.scrollIntoView({ block: 'center' }))
const scrollAway = (page: Page) => page.evaluate(() => window.scrollTo(0, 0))

/** What the picture shows now, from a real screenshot of it: where the red bar is (0 to 1 across), and whether the green still bar is there. */
async function look(page: Page) {
  const b = (await box(page).boundingBox())!
  const png = (await page.screenshot({ clip: b })).toString('base64')
  return page.evaluate(async (data) => {
    const img = new Image()
    img.src = `data:image/png;base64,${data}`
    await img.decode()
    const c = document.createElement('canvas')
    c.width = img.width
    c.height = img.height
    const g = c.getContext('2d')!
    g.drawImage(img, 0, 0)
    const px = g.getImageData(0, 0, c.width, c.height).data
    let red = -1
    let green = false
    for (let x = 0; x < c.width && red < 0; x++) {
      const i = ((c.height >> 1) * c.width + x) * 4
      if (px[i] > 200 && px[i + 1] < 80 && px[i + 2] < 80) red = x / c.width
    }
    for (let x = 0; x < c.width; x++) {
      const i = ((c.height >> 1) * c.width + x) * 4
      if (px[i + 1] > 200 && px[i] < 80 && px[i + 2] < 80) green = true
    }
    return { red, green }
  }, png)
}

/**
 * The still is on screen. Tried again until it is: the page scrolls to it smoothly and it loads lazily
 * on the way, so a busy machine paints it later than any fixed wait (CI run 52897417209, 2026-12-31).
 */
const expectStillShown = (page: Page) =>
  expect(async () => {
    await expect(box(page)).toBeInViewport({ ratio: 1, timeout: 1000 })
    expect((await look(page)).green, 'the still is painted').toBe(true)
  }).toPass({ timeout: 10_000 })

test('a picture with a still version is the still in the server markup and with no script', async ({ page, request }) => {
  const [slug] = await postSlugs(request)
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto(`/blog/${slug}`)
  await injectStill(page, false)
  // No controller started: still markup only, one img, at its own size.
  await expect(overlay(page)).toHaveCount(0)
  await scrollToFigure(page)
  await expectStillShown(page)
  await expect(page.locator('#fixture img')).toHaveCount(1)
  expect(await stillImg(page).evaluate((el: HTMLImageElement) => el.currentSrc)).toContain('still-400x80.svg')
  const shown = (await box(page).boundingBox())!
  expect(shown.width / shown.height).toBeCloseTo(5, 1)
})

test('the animated picture plays from its first frame each time it comes into view', async ({ page, request }, testInfo) => {
  const [slug] = await postSlugs(request)
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto(`/blog/${slug}`)
  await injectStill(page)

  // Out of view: still, nothing animated loaded on top.
  await expect(overlay(page)).toHaveCount(0)

  // Into view: the animated source takes over, and it has been running since its first frame.
  await scrollToFigure(page)
  await expect(overlay(page)).toHaveCount(1)
  expect(await overlay(page).evaluate((el: HTMLImageElement) => el.src)).toMatch(/anim-400x80\.svg\?(?!.*\br=)[^#]*$/)
  await expect.poll(() => overlay(page).evaluate((el: HTMLImageElement) => el.complete)).toBe(true)
  await page.waitForTimeout(3000)
  await testInfo.attach('desktop-animated', { body: await page.screenshot(), contentType: 'image/png' })
  const first = await look(page)
  expect(first.green, 'the still is covered').toBe(false)
  expect(first.red, 'about 3s of 20s in').toBeGreaterThan(0.08)

  // Out of view: back to the still, the animated element is gone.
  await scrollAway(page)
  await expect(overlay(page)).toHaveCount(0)
  await expect(stillImg(page)).toHaveCSS('visibility', 'visible')

  // Into view again: a new element, and the bar is back near the start (not ~3.5s in).
  await scrollToFigure(page)
  await expect(overlay(page)).toHaveCount(1)
  expect(await overlay(page).evaluate((el: HTMLImageElement) => el.src)).toMatch(/anim-400x80\.svg\?.*&r=2$/)
  await expect.poll(() => overlay(page).evaluate((el: HTMLImageElement) => el.complete)).toBe(true)
  const second = await look(page)
  expect(second.red, 'restarted: well before where the first run was').toBeLessThan(first.red - 0.04)
  expect(second.red).toBeLessThan(0.1)
})

test('reduced motion keeps the still, and the setting is followed while the picture is in view', async ({ page, request }) => {
  const [slug] = await postSlugs(request)
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(`/blog/${slug}`)
  await injectStill(page)
  await scrollToFigure(page)
  await page.waitForTimeout(1200)
  await expect(overlay(page)).toHaveCount(0)
  await expectStillShown(page)

  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await expect(overlay(page)).toHaveCount(1)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(overlay(page)).toHaveCount(0)
  await expectStillShown(page)
})

test('on a phone the still and the animated phone versions are used', async ({ page, request }, testInfo) => {
  const [slug] = await postSlugs(request)
  await page.setViewportSize({ width: 390, height: 800 })
  await page.goto(`/blog/${slug}`)
  await injectStill(page)
  await scrollToFigure(page)
  await expect(overlay(page)).toHaveCount(1)
  expect(await overlay(page).evaluate((el: HTMLImageElement) => el.currentSrc)).toContain('animphone-200x160.svg')
  await expect.poll(() => overlay(page).evaluate((el: HTMLImageElement) => el.complete)).toBe(true)
  const b = (await box(page).boundingBox())!
  expect(b.height / b.width).toBeCloseTo(160 / 200, 1)
  await testInfo.attach('phone-animated', { body: await page.screenshot({ clip: b }), contentType: 'image/png' })
  await scrollAway(page)
  await expect(overlay(page)).toHaveCount(0)
  expect(await stillImg(page).evaluate((el: HTMLImageElement) => el.currentSrc)).toContain('stillphone-200x160.svg')
  // Resizing across 640px swaps the animated source with the viewport.
  await page.setViewportSize({ width: 1280, height: 900 })
  await scrollToFigure(page)
  await expect(overlay(page)).toHaveCount(1)
  expect(await overlay(page).evaluate((el: HTMLImageElement) => el.currentSrc)).toContain('anim-400x80.svg')
})
