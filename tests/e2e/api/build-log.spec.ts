import { test, expect } from '@playwright/test'

/**
 * The build log's search and share wiring: sitemap, structured data and the
 * share card. Runs against the recorded GitHub fixture (BUILD_LOG_FIXTURE=1).
 */

test('the sitemap lists the build log, dated by its newest entry', async ({ request }) => {
  const xml = await (await request.get('/sitemap.xml')).text()
  const entry = xml.match(/<url>\s*<loc>https:\/\/n8builds\.dev\/builds<\/loc>\s*<lastmod>([^<]+)<\/lastmod>/)
  expect(entry, '/builds in the sitemap with a lastmod').toBeTruthy()
  // The fixture's newest entry is this site's own work on 2026-10-26 (Los Angeles).
  expect(entry![1]).toMatch(/^2026-10-2[67]T/)
})

test('the build log describes its builds as an ItemList, most recently active first', async ({ request }) => {
  const html = await (await request.get('/builds')).text()
  const lists = [...html.matchAll(/<script type="application\/ld\+json">([^<]*)<\/script>/g)]
    .map((m) => JSON.parse(m[1]))
    .filter((data) => data['@type'] === 'ItemList')
  expect(lists).toHaveLength(1)
  const items = lists[0].itemListElement as { position: number; name: string; url: string }[]
  // The builds (the developer portfolio's page since round 12 of 2026-11-09), then the projects the log follows without a build page (round 5 of
  // 2026-11-02, data/logBuilds.ts; Who Am I?, Pivot and FitFlow 7 joined in round 7), each
  // linking where the site shows it.
  // NetTrailers and n8games since 2026-11-26: NetTrailers' item is its page on the portfolio.
  // FitFlow 7 and Who Am I? went unlisted on 2026-11-26, so they are no items.
  // Tend, demo-kit and the dotfiles joined on 2026-12-02.
  expect(items.map((i) => i.position)).toEqual(Array.from({ length: 24 }, (_, i) => i + 1))
  expect(items.map((i) => i.url)).toContain('https://portfolio.n8builds.dev/projects/net-trailers')
  expect(items.map((i) => i.url)).toContain('https://n8builds.dev/builds/n8games')
  for (const slug of ['pivot', 'keysready', 'tend']) expect(items.map((i) => i.url)).toContain(`https://n8builds.dev/upcoming#${slug}`)
  expect(items.map((i) => i.url)).toContain('https://n8builds.dev/upcoming#feelium')
  expect(items[0]).toMatchObject({ name: 'n8builds.dev', url: 'https://n8builds.dev/builds/n8builds' })
  expect(items[1]).toMatchObject({ name: 'Solara', url: 'https://n8builds.dev/builds/solara' })
  // Wren left the site (2026-11-11), and the unlisted upcoming projects are followed without being
  // named: none is an item, and the page's source names none of them.
  for (const gone of ['/builds/wren', '/builds/vibelog', '/upcoming#strollz', '/upcoming#vibelog', '/upcoming#fitflow7', '/upcoming#whoami']) {
    expect(items.map((i) => i.url)).not.toContain(`https://n8builds.dev${gone}`)
  }
  expect(html.match(/\bWren\b|Strollz|VibeLog|Asset Arsenal|strollz|vibelog/)?.[0]).toBeUndefined()
})

test('the build log shares its own 1200x630 card', async ({ request }) => {
  const html = await (await request.get('/builds')).text()
  expect(html).toContain('<meta property="og:image" content="https://n8builds.dev/builds/og.png"')
  expect(html).toContain('<title>The build log | n8builds</title>')

  const image = await request.get('/builds/og.png')
  expect(image.status()).toBe(200)
  expect(image.headers()['content-type']).toBe('image/png')
  const bytes = await image.body()
  expect({ width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) }).toEqual({ width: 1200, height: 630 })
})

test('the build log is server-rendered: the figures and the newest entries are in the HTML', async ({ request }) => {
  const html = await (await request.get('/builds')).text()
  expect(html.match(/<li [^>]*data-entry=/g)).toHaveLength(6)
  expect(html).toMatch(/changes shipped in 12 months, in 24 builds/)
  // The list's other entries travel with the page, for its search and "Show more".
  expect(html).toContain('TL;DW 1.0 is packaged for the Chrome Web Store')
  expect(html).not.toContain('sync portfolios from upstream')
})

test('the build log months are public JSON: the card figures and day bars, newest month first', async ({ request }) => {
  const response = await request.get('/builds/months.json')
  expect(response.status()).toBe(200)
  expect(response.headers()['content-type']).toContain('application/json')
  // Read by the owner's portfolio from another origin.
  expect(response.headers()['access-control-allow-origin']).toBe('*')
  const body = (await response.json()) as {
    version: number
    url: string
    months: { id: string; title: string; changes: number; days: { day: string; count: number; future?: boolean }[] }[]
  }
  expect(body.version).toBe(1)
  expect(body.url).toBe('https://n8builds.dev/builds')
  expect(body.months.length).toBeGreaterThan(1)
  for (const month of body.months) {
    expect(month.title).toMatch(/^([A-Z][a-z]+ \d{4}|Last 30 days)$/)
    // The headline is the bars' total, as on the card.
    expect(month.changes).toBe(month.days.reduce((n, d) => n + d.count, 0))
    expect(month.days.length).toBeGreaterThanOrEqual(28)
  }
  // Newest first: each later month is an earlier `YYYY-MM`.
  const ids = body.months.slice(1).map((m) => m.id)
  expect(ids).toEqual([...ids].sort().reverse())
})

test("one month's rows are JSON for the homepage card, cached like the page, and an unknown month is a 404", async ({ request }) => {
  const response = await request.get('/api/build-log/2026-07')
  expect(response.status()).toBe(200)
  expect(response.headers()['cache-control']).toContain('s-maxage=21600')
  const body = (await response.json()) as {
    version: number
    id: string
    rows: { id: string; build: string; name: string; kind: string; day: string; dayLabel: string; title: string; href?: string }[]
  }
  expect(body).toMatchObject({ version: 1, id: '2026-07' })
  expect(body.rows.length).toBeGreaterThan(0)
  // Newest first, every row from that month, linking to its build in the full log.
  const days = body.rows.map((r) => r.day)
  expect(days).toEqual([...days].sort().reverse())
  for (const row of body.rows) {
    expect(row.day.startsWith('2026-07')).toBe(true)
    expect(row.href).toBe(`/builds?build=${row.build}`)
    expect(row.name.length).toBeGreaterThan(0)
  }
  // Only what the card shows: no unnamed work, no release notes in full.
  expect(JSON.stringify(body)).not.toMatch(/other-work|"notes"/)

  // The first month too (it comes with the page, but the answer is the same).
  expect((await request.get('/api/build-log/2026-10')).status()).toBe(200)
  for (const missing of ['2019-01', 'recent', 'nope', '2026-13']) {
    expect((await request.get(`/api/build-log/${missing}`)).status(), missing).toBe(404)
  }
})
