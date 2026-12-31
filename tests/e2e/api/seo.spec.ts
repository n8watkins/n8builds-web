import { test, expect, type APIRequestContext } from '@playwright/test'

/**
 * Search and share metadata for every page in the sitemap: a canonical URL, a
 * matching og:url, and a preview image that actually loads. Pages that set
 * their own openGraph replace the layout's entirely (Next.js merges metadata
 * shallowly), so this guards against a page silently losing its image.
 */

const SITE = 'https://n8builds.dev'

/** Map an absolute production URL onto the local test server. */
const local = (url: string) => url.replace(SITE, '')

/** Decode the HTML entities React writes into attribute values. */
const decode = (value: string) =>
  value.replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')

function meta(html: string, attr: 'property' | 'name', key: string): string | undefined {
  const tag = html.match(new RegExp(`<meta ${attr}="${key}" content="([^"]*)"`))
  return tag?.[1] && decode(tag[1])
}

function canonical(html: string): string | undefined {
  return html.match(/<link rel="canonical" href="([^"]*)"/)?.[1]
}

async function sitemapUrls(request: APIRequestContext): Promise<string[]> {
  const xml = await (await request.get('/sitemap.xml')).text()
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1])
}

/** PNG dimensions from the IHDR chunk. */
function pngSize(bytes: Buffer) {
  expect(bytes.subarray(1, 4).toString('ascii'), 'PNG signature').toBe('PNG')
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) }
}

test('every sitemap page has a canonical URL and a working preview image', async ({ request }) => {
  const urls = await sitemapUrls(request)
  expect(urls.length).toBeGreaterThan(5)
  const titles = new Map<string, string>()

  for (const url of urls) {
    const response = await request.get(local(url) || '/')
    expect(response.status(), url).toBe(200)
    const html = await response.text()

    const title = html.match(/<title>([^<]*)<\/title>/)?.[1]
    expect(title, `${url} title`).toBeTruthy()
    expect(titles.get(title!), `${url} title is unique`).toBeUndefined()
    titles.set(title!, url)
    expect(meta(html, 'name', 'description'), `${url} description`).toBeTruthy()

    expect(canonical(html), `${url} canonical`).toBe(url)
    expect(meta(html, 'property', 'og:url'), `${url} og:url`).toBe(url)
    expect(meta(html, 'property', 'og:title'), `${url} og:title`).toBeTruthy()
    expect(meta(html, 'property', 'og:site_name'), `${url} og:site_name`).toBe('n8builds')

    const ogImage = meta(html, 'property', 'og:image')
    expect(ogImage, `${url} og:image`).toBeTruthy()
    expect(meta(html, 'name', 'twitter:image'), `${url} twitter:image`).toBe(ogImage)
    expect(meta(html, 'name', 'twitter:card'), `${url} twitter:card`).toBe('summary_large_image')

    // Only images served by this site can be checked locally.
    if (ogImage!.startsWith(SITE)) {
      const image = await request.get(local(ogImage!))
      expect(image.status(), `${url} og:image ${ogImage}`).toBe(200)
      expect(image.headers()['content-type'], `${url} og:image type`).toMatch(/^image\/(png|jpeg|webp)/)
    }
  }
})

test("the homepage's title, share title and description name Nathan Watkins", async ({ request }) => {
  const html = await (await request.get('/')).text()
  const title = 'Nathan Watkins builds in public | n8builds'
  expect(html).toContain(`<title>${title}</title>`)
  expect(meta(html, 'property', 'og:title')).toBe(title)
  expect(meta(html, 'name', 'twitter:title')).toBe(title)
  expect(meta(html, 'name', 'description')).toBe(
    'Think big. Ship fast. Apps, AI tools, Chrome extensions and local utilities by Nathan Watkins, and the build logs behind them.'
  )
})

test("a post's share card is its titled og.png card, with a short description", async ({ request }) => {
  const post = (await sitemapUrls(request)).find((url) => url.includes('/blog/'))
  expect(post, 'sitemap lists at least one post').toBeTruthy()

  const html = await (await request.get(local(post!))).text()
  const ogImage = meta(html, 'property', 'og:image')!
  expect(meta(html, 'property', 'og:image:width')).toBe('1200')
  expect(meta(html, 'property', 'og:image:height')).toBe('630')
  expect(meta(html, 'property', 'og:type')).toBe('article')
  expect(ogImage).toBe(`${post}/og.png`)
  // Previews show about 120 characters, and the card never ends mid-thought.
  const description = meta(html, 'property', 'og:description')!
  expect(description.length, description).toBeLessThanOrEqual(120)
  expect(description, description).not.toMatch(/…$/)
})

test('the generated share card route renders a 1200x630 picture for any post', async ({ request }) => {
  const post = (await sitemapUrls(request)).find((url) => url.includes('/blog/'))!
  const image = await request.get(`${local(post)}/og.png`)
  expect(image.status()).toBe(200)
  // A drawn card is a PNG; a post's own share image, shown as it is, is a JPEG.
  if (image.headers()['content-type'] === 'image/jpeg') return
  expect(image.headers()['content-type']).toBe('image/png')
  expect(pngSize(await image.body())).toEqual({ width: 1200, height: 630 })
})

test('an unknown post has no preview image route', async ({ request }) => {
  const response = await request.get('/blog/no-such-post-anywhere/og.png')
  expect(response.status()).toBe(404)
})

test('404 pages are noindex only, with their own title', async ({ request }) => {
  for (const path of ['/no-such-page', '/builds/no-such-build', '/blog/no-such-post']) {
    const response = await request.get(path)
    expect(response.status(), path).toBe(404)
    const html = await response.text()
    const robots = [...html.matchAll(/<meta name="robots" content="([^"]*)"/g)].map((m) => m[1])
    expect(robots, `${path} robots`).toEqual(['noindex'])
    expect(html, `${path} title`).toContain('<title>Not found | n8builds</title>')
  }
})

test('an unknown build is a server-rendered 404, not an empty shell', async ({ request }) => {
  const html = await (await request.get('/builds/no-such-build')).text()
  expect(html).toContain('<html lang="en"')
  expect(html).toContain('Nothing in the lab at this address')
})

test('the sitemap dates only pages with a real last edit', async ({ request }) => {
  const xml = await (await request.get('/sitemap.xml')).text()
  // Only posts, the blog index and the build log (its newest entry) carry a real modification date.
  const dated = [...xml.matchAll(/<url>\s*<loc>([^<]+)<\/loc>\s*<lastmod>/g)].map((m) => m[1])
  expect(dated.length).toBeGreaterThan(1)
  for (const url of dated) expect(url, 'only blog URLs and the build log have lastmod').toMatch(/\/blog(\/|$)|\/builds$/)
})

function jsonLd(html: string): Record<string, unknown>[] {
  return [...html.matchAll(/<script type="application\/ld\+json">([^<]*)<\/script>/g)].map((m) => JSON.parse(m[1]))
}

test('the homepage describes the site and its author as structured data', async ({ request }) => {
  const [data] = jsonLd(await (await request.get('/')).text())
  const types = (data['@graph'] as { '@type': string }[]).map((node) => node['@type'])
  expect(types).toEqual(['WebSite', 'Person'])
})

test('a blog post is a BlogPosting with its share image', async ({ request }) => {
  const post = (await sitemapUrls(request)).find((url) => url.includes('/blog/'))!
  const html = await (await request.get(local(post))).text()
  const [data] = jsonLd(html)
  expect(data).toMatchObject({ '@type': 'BlogPosting', url: post, mainEntityOfPage: post, image: meta(html, 'property', 'og:image') })
  expect(data.headline).toBeTruthy()
  expect(data.datePublished).toBeTruthy()
  expect(data.isPartOf).toMatchObject({ '@type': 'Blog', name: "N8's Notions", url: `${SITE}/blog` })
})

test("the blog is called N8's Notions in its title, heading and share tags", async ({ request }) => {
  const html = await (await request.get('/blog')).text()
  expect(decode(html.match(/<title>([^<]*)<\/title>/)![1])).toBe("N8's Notions | n8builds")
  expect(meta(html, 'property', 'og:title')).toBe("N8's Notions | n8builds")
  expect(decode(html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)![1].replace(/<[^>]+>/g, '')).trim()).toBe("N8's Notions")
  expect(html).not.toMatch(/N8 Notions/i)
})

test('retired routes redirect permanently', async ({ request }) => {
  for (const path of ['/lab', '/extensions', '/resources', '/builds/canihost', '/builds/repo-steward', '/builds/asset-arsenal', '/builds/jobsignal']) {
    const response = await request.get(path, { maxRedirects: 0 })
    expect(response.status(), path).toBe(308)
  }
})

// www.n8builds.dev is a second address of the Worker (wrangler.jsonc). Asked of the test server by its
// Host header, so nothing here reaches the live site.
test('www redirects permanently to the main address, keeping the path and query', async ({ request }) => {
  for (const path of ['/', '/blog', '/builds/scribe?from=www&x=1', '/api/health']) {
    const response = await request.get(path, { maxRedirects: 0, headers: { host: 'www.n8builds.dev' } })
    expect(response.status(), path).toBe(308)
    expect(new URL(response.headers().location).href, path).toBe(`${SITE}${path}`)
  }
  const main = await request.get('/blog', { maxRedirects: 0, headers: { host: 'n8builds.dev' } })
  expect(main.status(), 'the main address does not redirect').toBe(200)
})

// Owner, 2026-12-21: "yes make the preview the real Scribe page"; 2026-12-28, of the one with voice paste: "yes make it the real page once 0.22.0 is out".
test("Scribe's old previews redirect to its page; the other builds' previews are still there", async ({ request }) => {
  for (const path of ['/preview/builds/scribe', '/preview/builds/scribe-voice']) {
    const response = await request.get(path, { maxRedirects: 0 })
    expect(response.status(), path).toBe(308)
    expect(response.headers().location, path).toBe('/builds/scribe')
  }
  for (const slug of ['pulse', 'traybay']) {
    const preview = await request.get(`/preview/builds/${slug}`, { maxRedirects: 0 })
    expect(preview.status(), slug).toBe(200)
  }
})

// Owner, 2026-12-27: "yes, put it on the homepage", with the kit at its own public address.
test("the kit's and Recent updates' old previews redirect, and the kit's pages can be found", async ({ request }) => {
  for (const [path, target] of [
    ['/preview/kit', '/kit'],
    ['/preview/kit/terms', '/kit/terms'],
    ['/preview/updates', '/#updates'],
    ['/preview/updates-2', '/#updates'],
  ]) {
    const response = await request.get(path, { maxRedirects: 0 })
    expect(response.status(), path).toBe(308)
    expect(response.headers().location, path).toBe(target)
  }
  const sitemap = await (await request.get('/sitemap.xml')).text()
  for (const path of ['/kit', '/kit/components', '/kit/terms']) {
    expect(sitemap).toContain(`<loc>${SITE}${path}</loc>`)
    expect(meta(await (await request.get(path)).text(), 'name', 'robots') ?? '', path).not.toContain('noindex')
  }
})

test("Scribe's page is indexable, and describes the app truthfully to search engines", async ({ request }) => {
  const html = await (await request.get('/builds/scribe')).text()
  expect(meta(html, 'name', 'robots') ?? '').not.toContain('noindex')
  expect(canonical(html)).toBe(`${SITE}/builds/scribe`)
  expect(html).toContain('<title>Scribe: Speech-to-text for Windows | n8builds</title>')
  // Whole, not cut short, and nothing about audio that "never leaves": you can paste your recording.
  expect(meta(html, 'name', 'description')).toMatch(/^Speech-to-text for Windows\. .+ Scribe never uploads audio\.$/)
  expect(meta(html, 'property', 'og:image')).toMatch(/\/builds\/scribe\/og\.png/)
  expect(await (await request.get('/sitemap.xml')).text()).toContain(`<loc>${SITE}/builds/scribe</loc>`)
  const app = [...html.matchAll(/<script type="application\/ld\+json">([^<]*)<\/script>/g)].map((m) => JSON.parse(m[1])).find((d) => d['@type'] === 'SoftwareApplication')
  expect(app).toMatchObject({
    name: 'Scribe',
    url: `${SITE}/builds/scribe`,
    operatingSystem: 'Windows 10, Windows 11',
    // The release its Download fetches (the test fixture's).
    softwareVersion: '0.8.0',
    downloadUrl: `${SITE}/download/scribe`,
    offers: { price: 0 },
  })
})

test('every build page says what the build is, in its title and as structured data', async ({ request }) => {
  const builds = (await sitemapUrls(request)).filter((url) => /\/builds\/[^/]+$/.test(url))
  expect(builds.length).toBeGreaterThan(5)
  for (const url of builds) {
    const html = await (await request.get(local(url))).text()
    const title = decode(html.match(/<title>([^<]*)<\/title>/)![1])
    expect(title, url).toMatch(/^.+: .+ \| n8builds$/)
    const about = jsonLd(html).filter((d) => d.url === url)
    expect(about, `${url} structured data`).toHaveLength(1)
    expect(title.startsWith(`${about[0].name}: `), url).toBe(true)
  }
})

test('the extensions link their privacy policies, and /favicon.ico is there', async ({ request }) => {
  for (const slug of ['voicedock', 'tldw']) {
    expect(await (await request.get(`/builds/${slug}`)).text(), slug).toContain(`href="/privacy/${slug}"`)
    expect((await request.get(`/privacy/${slug}`)).status(), slug).toBe(200)
  }
  // The policy text is the extension's own: Gemini only, since v1.4.0.
  const policy = await (await request.get('/privacy/tldw')).text()
  expect(policy).toContain('with no other AI service')
  expect(policy).not.toMatch(/ChatGPT|NotebookLM/)
  const icon = await request.get('/favicon.ico')
  expect(icon.status()).toBe(200)
  expect((await icon.body()).readUInt32LE(0)).toBe(0x00010000)
})

test("Wren's old page lands on the portfolio projects page (it left this site on 2026-11-11)", async ({ request }) => {
  const response = await request.get('/builds/wren', { maxRedirects: 0 })
  expect(response.status()).toBe(308)
  expect(response.headers().location).toBe('https://portfolio.n8builds.dev/projects')
  const sitemap = await (await request.get('/sitemap.xml')).text()
  expect(sitemap).not.toContain('/builds/wren')
  expect(sitemap).toContain('/builds/openping')
  // Nor does the sitemap name an unlisted upcoming project: /upcoming is one address.
  expect(sitemap.match(/strollz|vibelog|asset-arsenal/)?.[0]).toBeUndefined()
})

test('temporary redirects: builds on hold (so they can come back at the same URL) and Tools', async ({ request }) => {
  for (const [path, target] of [
    ['/builds/chrome-extension-kit', '/#extensions'],
    ['/builds/vibelog', '/#lab'],
    // Tools are the ones the owner built and uses, Scribe first, on /loadout.
    ['/tools', '/loadout#tools-i-built'],
  ]) {
    const response = await request.get(path, { maxRedirects: 0 })
    expect(response.status(), path).toBe(307)
    expect(response.headers().location, path).toBe(target)
  }
})

// A page that is only in the sitemap, with no link from the site, is an
// orphan: crawlers rank it poorly and visitors can never reach it. Every build
// page is linked from the homepage or from /builds, which the homepage links to
// (Portfolio Rank is linked from both and from two build pages; this site's and
// the portfolio's pages from the footer).
// n8games' own games have pages under its build page (/builds/n8games/<game>), linked from it.
test('every build page in the sitemap is linked from the homepage, /builds or its build page', async ({ request }) => {
  const builds = (await sitemapUrls(request)).filter((url) => url.includes('/builds/')).map(local)
  const home = await (await request.get('/')).text()
  expect(home).toMatch(/href="\/builds"/)
  const html = home + (await (await request.get('/builds')).text()) + (await (await request.get('/builds/n8games')).text())
  const linked = new Set([...html.matchAll(/href="(\/builds\/[^"#?]+)"/g)].map((m) => m[1]))
  expect(builds.length).toBeGreaterThan(5)
  expect(builds.filter((path) => !linked.has(path)), 'build pages with no link from the homepage or /builds').toEqual([])
})

test("Appturnity's old build page goes to appturnity.com", async ({ request }) => {
  const response = await request.get('/builds/appturnity', { maxRedirects: 0 })
  expect(response.status()).toBe(308)
  expect(response.headers().location).toBe('https://appturnity.com/')
})

// n8builds.dev/portfolio, /techforpros and /appturnity are counted short links (lib/referrals.ts):
// a 302 to a known page, with UTM tags, never cached, and never to a page a visitor names.
test('the counted short links land on known pages only', async ({ request }) => {
  for (const [path, target] of [
    ['/portfolio', 'https://portfolio.n8builds.dev/?utm_source=n8builds.dev&utm_medium=referral&utm_content=other'],
    ['/portfolio?from=email', 'https://portfolio.n8builds.dev/?utm_source=n8builds.dev&utm_medium=referral&utm_content=email'],
    ['/techforpros?from=navbar', 'https://techforpros.com/?utm_source=n8builds.dev&utm_medium=referral&utm_content=navbar'],
    ['/techforpros?from=card&to=https://evil.example', 'https://techforpros.com/?utm_source=n8builds.dev&utm_medium=referral&utm_content=card'],
    ['/appturnity?from=navbar', 'https://appturnity.com/?utm_source=n8builds.dev&utm_medium=referral&utm_content=navbar'],
    ['/appturnity?from=card&to=free-website', 'https://appturnity.com/?utm_source=n8builds.dev&utm_medium=referral&utm_content=card#free-website'],
    ['/appturnity?from=evil&to=https://evil.example', 'https://appturnity.com/?utm_source=n8builds.dev&utm_medium=referral&utm_content=other'],
  ]) {
    const response = await request.get(path, { maxRedirects: 0 })
    expect(response.status(), path).toBe(302)
    expect(response.headers().location, path).toBe(target)
    expect(response.headers()['cache-control'], path).toContain('no-store')
  }
})
