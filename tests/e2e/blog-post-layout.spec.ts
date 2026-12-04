import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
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
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto(`/blog/${slug}`)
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
  await page.setViewportSize({ width: 1280, height: 900 })
  const rail = page.getByRole('complementary', { name: 'Subscribe and follow' })
  const follow = rail.getByRole('region', { name: 'Follow on X' })

  // Off (the default): the rail is the Follow on X card alone, with no empty box or gap above it.
  await page.goto(`/blog/${slug}`)
  await expect(rail).toBeVisible()
  await expect(follow).toBeVisible()
  await expect(page.locator('[data-newsletter]')).toHaveCount(0)
  const first = await rail.boundingBox()
  const card = await follow.boundingBox()
  expect(card!.y - first!.y).toBeLessThanOrEqual(8)

  // On: the newsletter card leads the rail, above Follow on X, and ends the post as well.
  await context.addCookies([{ name: 'n8-newsletter-test', value: 'on', url: baseURL! }])
  await page.goto(`/blog/${slug}`)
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
  await page.setViewportSize({ width: 640, height: 800 })
  await page.goto(`/blog/${slug}`)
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

test('the post body text is 16px below 1280px, 18px from 1280px and 20px from 1920px, with a readable line', async ({ page, request }) => {
  const [slug] = await postSlugs(request)
  const measure = async (width: number) => {
    await page.setViewportSize({ width, height: 900 })
    await page.goto(`/blog/${slug}`)
    // The longest body paragraph: its font size, and how many characters of it fit on a line.
    return page.locator('#post-article p.mb-5.leading-relaxed').evaluateAll((els) => {
      const el = els.reduce((a, b) => ((b.textContent ?? '').length > (a.textContent ?? '').length ? b : a))
      const s = getComputedStyle(el)
      const ctx = document.createElement('canvas').getContext('2d')!
      ctx.font = `${s.fontStyle} ${s.fontWeight} ${s.fontSize} ${s.fontFamily}`
      const text = el.textContent ?? ''
      const average = ctx.measureText(text).width / text.length
      return {
        fontSize: s.fontSize,
        lineHeight: parseFloat(s.lineHeight) / parseFloat(s.fontSize),
        charsPerLine: el.getBoundingClientRect().width / average,
      }
    })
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
