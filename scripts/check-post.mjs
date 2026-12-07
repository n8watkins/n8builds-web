#!/usr/bin/env node
// After publishing a blog post: opens the real page in Chromium and WebKit, at phone (390) and
// desktop (1280) width, and checks that everything the post uses works. Reads the live site only
// (GET requests and browser clicks); it never calls the revalidate endpoint.
//
// Usage: node scripts/check-post.mjs <slug> [--base https://n8builds.dev] [--json] [--shots <dir>]
//        npm run check:post -- <slug>
//        devguard slot -- node scripts/check-post.mjs <slug>     (browsers are heavy jobs)
//
// Each check is pass, fail, warn or n/a (the post does not have that feature). Exit code 1 on any fail.
// Not part of CI: it reads the live site.

import { mkdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium, webkit } from '@playwright/test'

const args = process.argv.slice(2)
const flag = (name) => args.includes(name)
const option = (name) => {
  const i = args.indexOf(name)
  return i >= 0 ? args[i + 1] : undefined
}
const optionValues = new Set([option('--base'), option('--shots')].filter(Boolean))
const slug = args.find((a) => !a.startsWith('--') && !optionValues.has(a))
if (!slug) {
  console.error(
    'Usage: node scripts/check-post.mjs <slug> [--base <origin>] [--json] [--shots <dir>]'
  )
  process.exit(2)
}
const BASE = (option('--base') || 'https://n8builds.dev').replace(/\/$/, '')
const AS_JSON = flag('--json')
const SHOTS = option('--shots')
if (SHOTS) mkdirSync(SHOTS, { recursive: true })

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const WIDTHS = [
  { name: '390', width: 390, height: 844, mobile: true },
  { name: '1280', width: 1280, height: 900, mobile: false },
]

// ---- results -------------------------------------------------------------------------------

/** @typedef {'pass'|'fail'|'warn'|'na'} Status */
const pass = (detail = '') => ({ status: 'pass', detail })
const fail = (detail) => ({ status: 'fail', detail })
const warn = (detail) => ({ status: 'warn', detail })
const na = (detail = '') => ({ status: 'na', detail })

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const slugPattern = new RegExp(`/blog/${slug.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\w-])`)

/** How many posts the home page shows, read from the code so the check follows a change. */
function homeCount() {
  try {
    const src = readFileSync(join(ROOT, 'app/page.tsx'), 'utf8')
    return Number(src.match(/getRecentPosts\(\s*(\d+)\s*\)/)?.[1]) || 4
  } catch {
    return 4
  }
}

const get = (path, init) =>
  fetch(BASE + path, { redirect: 'follow', signal: AbortSignal.timeout(30_000), ...init })

// ---- checks that need no browser (once per run) --------------------------------------------

async function siteChecks() {
  const out = {}
  const run = async (name, fn) => {
    try {
      out[name] = await fn()
    } catch (e) {
      out[name] = fail(`${e.name}: ${e.message}`)
    }
  }
  let markdown = null

  await run('markdown route', async () => {
    const res = await get(`/blog/${slug}/markdown`)
    const type = res.headers.get('content-type') || ''
    if (res.status !== 200) return fail(`HTTP ${res.status}`)
    if (!type.includes('text/markdown')) return fail(`content-type ${type}`)
    markdown = await res.text()
    const title = (await (await get(`/blog/${slug}`)).text())
      .match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1]
      ?.replace(/<[^>]+>/g, '')
      .trim()
    const first = markdown.split('\n').find((l) => l.trim()) || ''
    if (!title) return warn('200 text/markdown; title not found on the page to compare')
    const plain = (s) =>
      s
        .replace(/&#x27;|&#39;|&apos;/g, "'")
        .replace(/&amp;/g, '&')
        .replace(/&quot;/g, '"')
        .replace(/^#+\s*/, '')
        .trim()
    return plain(first) === plain(title) ||
      plain(first).includes(plain(title)) ||
      plain(title).includes(plain(first))
      ? pass(`${markdown.length} chars`)
      : fail(`starts with "${first.slice(0, 60)}", title is "${title.slice(0, 60)}"`)
  })

  await run('og image', async () => {
    const res = await get(`/blog/${slug}/og.png`)
    const type = res.headers.get('content-type') || ''
    return res.status === 200 && type.includes('image/png')
      ? pass()
      : fail(`HTTP ${res.status} ${type}`)
  })

  let rss = ''
  const listed = async (name, path) => {
    const res = await get(path)
    if (res.status !== 200) return fail(`${path} answers HTTP ${res.status}`)
    const body = await res.text()
    if (path === '/blog/rss.xml') rss = body
    return slugPattern.test(body) ? pass() : fail(`not listed on ${path}`)
  }
  await run('listed on /blog', () => listed('blog', '/blog'))
  await run('listed in rss', () => listed('rss', '/blog/rss.xml'))
  await run('listed in sitemap', () => listed('sitemap', '/sitemap.xml'))
  await run('listed on /', async () => {
    const count = homeCount()
    const links = [...rss.matchAll(/<item>[\s\S]*?<link>([^<]+)<\/link>/g)].map((m) => m[1])
    const rank = links.findIndex((l) => slugPattern.test(l))
    if (rank < 0) return na('not in the feed, so its rank is unknown')
    if (rank >= count) return na(`rank ${rank + 1}, the home page shows the newest ${count}`)
    return listed('home', '/')
  })
  return { out, markdown }
}

// ---- checks in the browser (per engine and width) ------------------------------------------

async function scrollThrough(page) {
  const height = await page.evaluate(() => document.documentElement.scrollHeight)
  const step = await page.evaluate(() => Math.round(innerHeight * 0.7))
  for (let y = 0; y < height; y += step) {
    await page.evaluate((top) => window.scrollTo(0, top), y)
    await sleep(120)
  }
  await page.evaluate(() => window.scrollTo(0, 0))
  await sleep(200)
}

const overlaySrc = (box) =>
  box.evaluate((el) => {
    const img = el.querySelector('[data-still-overlay] img')
    return img ? img.currentSrc || img.src : null
  })

async function waitOverlay(box, wantPresent, timeout = 6000) {
  const end = Date.now() + timeout
  while (Date.now() < end) {
    const src = await overlaySrc(box)
    if (wantPresent ? src : !src) return src ?? true
    await sleep(150)
  }
  return null
}

const scrollTo = (box) =>
  box.evaluate((el) => el.scrollIntoView({ block: 'center', inline: 'nearest' }))
const scrollAway = (box) =>
  box.evaluate((el) => {
    const r = el.getBoundingClientRect()
    const top = window.scrollY + r.top
    window.scrollTo(0, top > innerHeight * 2 ? 0 : document.documentElement.scrollHeight)
  })

async function pageChecks(browserType, browserName, vp, markdown, expectedVideos) {
  const out = {}
  const browser = browserType
  const context = await browser.newContext({
    viewport: { width: vp.width, height: vp.height },
    isMobile: vp.mobile,
    hasTouch: vp.mobile,
    deviceScaleFactor: vp.mobile ? 2 : 1,
    ...(browserName === 'chromium' ? { permissions: ['clipboard-read', 'clipboard-write'] } : {}),
  })
  const page = await context.newPage()
  const bad = []
  page.on('response', (r) => {
    if (r.status() >= 400) bad.push(`${r.status()} ${r.url().slice(0, 110)}`)
  })
  const run = async (name, fn) => {
    try {
      out[name] = await fn()
    } catch (e) {
      out[name] = fail(`${e.name}: ${e.message.split('\n')[0]}`)
    }
  }

  let main
  try {
    main = await page.goto(`${BASE}/blog/${slug}`, { waitUntil: 'load', timeout: 45_000 })
  } catch (e) {
    out['page 200'] = fail(e.message.split('\n')[0])
    await context.close()
    return out
  }
  if (main?.status() !== 200) {
    out['page 200'] = fail(`HTTP ${main?.status()}`)
    await context.close()
    return out
  }
  await page.waitForSelector('article', { timeout: 15_000 }).catch(() => {})
  await sleep(1000)

  // Animated images must not play before they are scrolled to.
  const stills = page.locator('article [data-still-anim]')
  const stillCount = await stills.count()
  const early = []
  for (let i = 0; i < stillCount; i++) {
    const box = stills.nth(i)
    const offscreen = await box.evaluate((el) => el.getBoundingClientRect().top > innerHeight + 100)
    if (offscreen && (await overlaySrc(box))) early.push(i + 1)
  }

  await scrollThrough(page)

  await run('images', async () => {
    const end = Date.now() + 8000
    let report
    while (Date.now() < end) {
      report = await page.evaluate(() => {
        const article = document.querySelector('article').getBoundingClientRect()
        const imgs = [...document.querySelectorAll('article img')].filter((i) => {
          const r = i.getBoundingClientRect()
          return (
            r.width > 0 &&
            r.height > 0 &&
            getComputedStyle(i).visibility !== 'hidden' &&
            !i.closest('[data-still-overlay]')
          )
        })
        const broken = imgs
          .filter((i) => !(i.complete && i.naturalWidth > 0))
          .map((i) => (i.currentSrc || i.src).slice(0, 90))
        const wide = imgs
          .filter((i) => {
            const r = i.getBoundingClientRect()
            return r.right > article.right + 1 || r.left < article.left - 1
          })
          .map((i) => (i.currentSrc || i.src).slice(0, 90))
        return { total: imgs.length, broken, wide }
      })
      if (!report.broken.length) break
      await sleep(500)
    }
    if (!report.total) return na('no images')
    if (report.broken.length) return fail(`${report.broken.length} not loaded: ${report.broken[0]}`)
    if (report.wide.length)
      return fail(`${report.wide.length} wider than the article: ${report.wide[0]}`)
    return pass(`${report.total} images`)
  })

  await run('no horizontal scroll', async () => {
    const { sw, iw } = await page.evaluate(() => ({
      sw: document.documentElement.scrollWidth,
      iw: innerWidth,
    }))
    return sw <= iw ? pass() : fail(`scrollWidth ${sw} > ${iw}`)
  })

  await run('copy markdown', async () => {
    const button = page.getByRole('button', { name: /^Copy Markdown$/ })
    if (!(await button.count())) return fail('no "Copy Markdown" button')
    await button.scrollIntoViewIfNeeded()
    await page.waitForFunction(
      () =>
        [...document.querySelectorAll('button')].some(
          (b) => /Copy Markdown/.test(b.textContent) && !b.disabled
        ),
      null,
      { timeout: 15_000 }
    )
    await button.click()
    try {
      await page.getByText('Markdown copied', { exact: true }).waitFor({ timeout: 10_000 })
    } catch {
      const label = await button.textContent().catch(() => '?')
      return fail(`no "Markdown copied" (button says "${label}")`)
    }
    if (browserName !== 'chromium') return pass('label shown')
    const text = await page.evaluate(() => navigator.clipboard.readText())
    if (markdown == null) return warn('label shown; no Markdown fetched to compare')
    return text.length === markdown.length
      ? pass(`clipboard ${text.length} chars`)
      : fail(`clipboard ${text.length} chars, route ${markdown.length}`)
  })

  await run('x video cards', async () => {
    const videos = page.locator('article video[data-autoplay]')
    // A failed player removes its <video>, so the count comes from the server HTML.
    const n = Math.max(await videos.count(), expectedVideos)
    if (!n) return na('no autoplay cards')
    const problems = []
    const unverifiable = []
    for (let i = 0; i < n; i++) {
      const v = page.locator('article video[data-autoplay]').nth(i)
      const card = v.locator('xpath=ancestor::article[1]')
      if (await v.count())
        await v.evaluate((el) => el.scrollIntoView({ block: 'center' })).catch(() => {})
      let status = null
      const end = Date.now() + 25_000
      while (Date.now() < end) {
        status =
          (await page
            .locator('article video[data-autoplay]')
            .nth(i)
            .getAttribute('data-status', { timeout: 1000 })
            .catch(() => null)) ?? 'gone'
        if (status === 'ready' || status === 'failed' || status === 'gone') break
        await sleep(300)
      }
      if (status !== 'ready') {
        const msg = `card ${i + 1}: data-status ${status}`
        // WebKit on Linux has its own video decoder, which fails on MP4s that real
        // Safari plays; on a Mac WebKit uses Apple's player, so a failure there is real.
        ;(browserName === 'webkit' && process.platform !== 'darwin' ? unverifiable : problems).push(msg)
        continue
      }
      const s1 = await v.evaluate((el) => ({ muted: el.muted, loop: el.loop, t: el.currentTime }))
      await sleep(1800)
      const t2 = await v.evaluate((el) => el.currentTime)
      if (!s1.muted) problems.push(`card ${i + 1}: not muted`)
      if (!s1.loop) problems.push(`card ${i + 1}: not looping`)
      if (!(t2 > s1.t)) problems.push(`card ${i + 1}: currentTime stuck at ${t2.toFixed(2)}`)
      // The quoted post sits in a bordered box inside the card; hiding it must leave no such box.
      const quoteBoxes = await card.evaluate(
        (el) =>
          [...el.children].filter(
            (c) =>
              c.tagName === 'DIV' &&
              /overflow-hidden/.test(c.className) &&
              c.querySelector('img') &&
              /@/.test(c.textContent || '')
          ).length
      )
      if (quoteBoxes)
        problems.push(
          `card ${i + 1}: ${quoteBoxes} quoted post(s) rendered (fine only if the card does not hide it)`
        )
    }
    if (problems.length) return fail(problems.join('; '))
    if (unverifiable.length)
      return warn(`could not verify in the test Safari engine (${unverifiable.join('; ')})`)
    return pass(`${n} card${n > 1 ? 's' : ''}`)
  })

  await run('animated images', async () => {
    if (!stillCount) return na('no animated images with a still')
    const problems = []
    if (early.length) problems.push(`overlay before scrolling: ${early.join(',')}`)
    for (let i = 0; i < stillCount; i++) {
      const box = stills.nth(i)
      const label = `image ${i + 1}`
      await scrollTo(box)
      const first = await waitOverlay(box, true)
      if (!first) {
        problems.push(`${label}: no overlay in view`)
        continue
      }
      await scrollAway(box)
      if (!(await waitOverlay(box, false)))
        problems.push(`${label}: overlay stays after scrolling away`)
      await scrollTo(box)
      const second = await waitOverlay(box, true)
      if (!second) problems.push(`${label}: no overlay on the second showing`)
      else if (second === first) problems.push(`${label}: same address on the second showing`)
      else if (!/[?&]r=\d+/.test(second)) problems.push(`${label}: second address has no r= query`)
      await scrollAway(box)
      await waitOverlay(box, false)
    }
    // Reduced motion: switch it on and no overlay may appear.
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await sleep(300)
    for (let i = 0; i < stillCount; i++) {
      const box = stills.nth(i)
      await scrollTo(box)
      await sleep(1200)
      if (await overlaySrc(box)) problems.push(`image ${i + 1}: overlay under reduced motion`)
      await scrollAway(box)
    }
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    return problems.length
      ? fail(problems.join('; '))
      : pass(`${stillCount} image${stillCount > 1 ? 's' : ''}`)
  })

  await run('youtube embeds', async () => {
    const frames = page.locator('article iframe[src*="youtube"]')
    const n = await frames.count()
    if (!n) return na('no YouTube embeds')
    const small = []
    for (let i = 0; i < n; i++) {
      await frames.nth(i).evaluate((el) => el.scrollIntoView({ block: 'center' }))
      await sleep(400)
      const box = await frames.nth(i).boundingBox()
      if (!box || box.width < 50 || box.height < 50)
        small.push(
          `${i + 1}: ${box ? `${Math.round(box.width)}x${Math.round(box.height)}` : 'no box'}`
        )
    }
    return small.length
      ? fail(`iframe too small ${small.join(', ')}`)
      : pass(`${n} embed${n > 1 ? 's' : ''}`)
  })

  await page.evaluate(() => window.scrollTo(0, 0)).catch(() => {})
  await sleep(300)
  // Aborted requests (cancelled by the page) never reach 'response', so only real 4xx/5xx answers count.
  // giscus answers 404 for a post that has no discussion yet; that is its normal "no comments" answer.
  const real = bad.filter((b) => !/^404 https:\/\/giscus\.app\/api\/discussions/.test(b))
  out['page 200'] = real.length
    ? fail(`${real.length} request(s) failed: ${real.slice(0, 3).join(' | ')}`)
    : bad.length
      ? pass('no 4xx/5xx, except giscus 404 (no comments thread yet, its normal answer)')
      : pass('no 4xx/5xx requests')

  if (SHOTS) {
    await page
      .screenshot({ path: join(SHOTS, `${slug}-${browserName}-${vp.name}.png`), fullPage: true })
      .catch(() => {})
  }
  await context.close()
  return out
}

// ---- main ----------------------------------------------------------------------------------

const started = Date.now()
const probe = await get(`/blog/${slug}`).catch((e) => ({ status: 0, error: e.message }))
const result = { slug, base: BASE, site: {}, runs: [] }

if (probe.status !== 200) {
  result.site['page 200'] = fail(
    probe.status
      ? `${BASE}/blog/${slug} answers HTTP ${probe.status} (wrong slug, or not published yet)`
      : `cannot reach ${BASE}: ${probe.error}`
  )
} else {
  const expectedVideos = (await probe.text()).match(/<video[^>]*data-autoplay/g)?.length ?? 0
  const { out, markdown } = await siteChecks()
  result.site = out
  for (const [name, type] of [
    ['chromium', chromium],
    ['webkit', webkit],
  ]) {
    const browser = await type.launch({
      headless: true,
      args: name === 'chromium' ? ['--mute-audio'] : [],
    })
    try {
      for (const vp of WIDTHS) {
        let checks = await pageChecks(browser, name, vp, markdown, expectedVideos)
        // The test WebKit build sometimes crashes its page; that says nothing about the post, so try once more.
        if (Object.values(checks).some((c) => /crashed|has been closed/.test(c.detail))) {
          checks = await pageChecks(browser, name, vp, markdown, expectedVideos)
        }
        result.runs.push({ browser: name, width: vp.name, checks })
      }
    } finally {
      await browser.close()
    }
  }
}

// ---- report --------------------------------------------------------------------------------

const all = [...Object.values(result.site), ...result.runs.flatMap((r) => Object.values(r.checks))]
const count = (s) => all.filter((c) => c.status === s).length
result.summary = {
  pass: count('pass'),
  warn: count('warn'),
  fail: count('fail'),
  na: count('na'),
  seconds: Math.round((Date.now() - started) / 1000),
}
result.ok = result.summary.fail === 0

if (AS_JSON) {
  console.log(JSON.stringify(result, null, 2))
} else {
  const mark = { pass: 'pass', fail: 'FAIL', warn: 'warn', na: 'n/a' }
  const cols = result.runs.map((r) => `${r.browser} ${r.width}`)
  const names = [...new Set(result.runs.flatMap((r) => Object.keys(r.checks)))]
  const w =
    Math.max(24, ...names.map((n) => n.length), ...Object.keys(result.site).map((n) => n.length)) +
    2
  console.log(`check-post: ${BASE}/blog/${slug}\n`)
  const siteNames = Object.keys(result.site)
  if (siteNames.length) {
    console.log('Site-wide')
    for (const n of siteNames) console.log(`  ${n.padEnd(w)}${mark[result.site[n].status]}`)
  }
  if (result.runs.length) {
    console.log('\nIn the browser')
    console.log('  ' + ''.padEnd(w) + cols.map((c) => c.padEnd(14)).join(''))
    for (const n of names)
      console.log(
        '  ' +
          n.padEnd(w) +
          result.runs.map((r) => (r.checks[n] ? mark[r.checks[n].status] : '-').padEnd(14)).join('')
      )
  }
  const notes = [
    ...Object.entries(result.site).map(([n, c]) => ['site', n, c]),
    ...result.runs.flatMap((r) =>
      Object.entries(r.checks).map(([n, c]) => [`${r.browser} ${r.width}`, n, c])
    ),
  ].filter(
    ([, , c]) => c.status === 'fail' || c.status === 'warn' || (c.status === 'na' && c.detail)
  )
  if (notes.length) {
    console.log('\nDetails')
    const seen = new Set()
    for (const [where, n, c] of notes) {
      const key = `${n}|${c.status}|${c.detail}`
      if (c.status === 'na' && seen.has(key)) continue
      seen.add(key)
      console.log(`  [${mark[c.status]}] ${where} / ${n}: ${c.detail}`)
    }
  }
  const s = result.summary
  console.log(
    `\n${result.ok ? 'OK' : 'FAILED'}: ${s.pass} pass, ${s.warn} warn, ${s.fail} fail, ${s.na} n/a (${s.seconds}s)`
  )
}
process.exit(result.ok ? 0 : 1)
