// Opens the live site's main pages in a real browser and says whether visitors
// can use them. scripts/undo-bad-deploy.mjs undoes an update on the word of this
// file, so it calls a page broken only for something the site itself served:
//   - the page answers with an HTTP error, or never answers;
//   - its main heading never shows;
//   - our own code throws an error nothing catches;
//   - one of our own scripts or stylesheets fails to load.
// Everything it can't pin on the site is "unclear", never "broken": Cloudflare's
// flood guard or bot check stopping the runner, no way through to Cloudflare, a
// browser that crashes. Other sites' scripts and errors are not looked at.

/**
 * The pages looked at. Every one is also in STATIC_PAGES (tests/e2e/pages.spec.ts),
 * so a pull request has opened it in the same browser before it can go live.
 * No single blog posts: they embed other sites.
 */
export const PAGES = ['/', '/builds', '/builds/solara', '/blog']

/** Longer than a first visit takes: right after a deploy a page is rendered from scratch. */
const ANSWER_MS = 30_000
const HEADING_MS = 20_000
const LOAD_MS = 10_000
/** How long to keep listening for errors once the page has loaded. */
const SETTLE_MS = 2_000
/** Between the two rounds: an update still spreading, or one slow answer, is over by then. */
export const ROUND_GAP_MS = 60_000

/** components/ErrorBoundary.tsx puts its own h1 in place of a page that crashed. */
export const CRASHED = /something went wrong/i

/** Served by this site's Worker. Cloudflare adds scripts of its own under /cdn-cgi/. */
export function isOurs(url, base) {
  if (!URL.canParse(url)) return false
  const { origin, pathname } = new URL(url)
  return origin === new URL(base).origin && !pathname.startsWith('/cdn-cgi/')
}

/** Cloudflare turned the runner away: the flood guard (429) or a bot check. */
export const isTurnedAway = (status, headers) => status === 429 || Boolean(headers['cf-mitigated'])

/** What is wrong with a page, from what the browser saw. Empty when nothing is. */
export function faults({ status, openError, heading, errors, files }, base) {
  if (status >= 400) return [`it answered with error ${status}`]
  if (openError) return [`it did not open (${openError})`]
  return [
    ...(heading ? [] : ['its main heading never showed']),
    ...errors.filter((e) => isOurs(e.url, base)).map((e) => `our own code threw "${e.text}"`),
    ...files.filter((f) => isOurs(f.url, base)).map((f) => `our own file ${new URL(f.url).pathname} failed to load (${f.problem})`),
  ]
}

const firstLine = (error) => String(error?.message ?? error).split('\n')[0]
const isTimeout = (error) => error?.name === 'TimeoutError'

/** Opens one page and writes down what the browser saw. Throws when the browser itself fails. */
export async function visit(page, url, base) {
  const saw = { status: 0, openError: '', heading: false, turnedAway: false, errors: [], files: [] }
  page.on('response', (response) => {
    const request = response.request()
    const status = response.status()
    if (request.isNavigationRequest() && response.frame() === page.mainFrame()) saw.status = status
    if (isOurs(response.url(), base) && isTurnedAway(status, response.headers())) saw.turnedAway = true
    if (status >= 400 && ['script', 'stylesheet'].includes(request.resourceType())) saw.files.push({ url: response.url(), problem: String(status) })
  })
  page.on('requestfailed', (request) => {
    const problem = request.failure()?.errorText ?? 'failed'
    // Aborted means the page itself called it off, as it does with a prefetch.
    if (problem !== 'net::ERR_ABORTED' && ['script', 'stylesheet'].includes(request.resourceType())) saw.files.push({ url: request.url(), problem })
  })
  // Chrome's own event rather than Playwright's "pageerror", which doesn't say
  // which file a syntax error is in.
  const chrome = await page.context().newCDPSession(page)
  chrome.on('Runtime.exceptionThrown', ({ exceptionDetails: e }) => {
    saw.errors.push({ text: (e.exception?.description ?? e.text).split('\n')[0], url: e.stackTrace?.callFrames[0]?.url || e.url || '' })
  })
  await chrome.send('Runtime.enable')

  try {
    await page.goto(url, { waitUntil: 'commit', timeout: ANSWER_MS })
  } catch (error) {
    const net = /net::\w+/.exec(error.message)?.[0]
    if (!net && !isTimeout(error)) throw error
    saw.openError = net ?? `no answer in ${ANSWER_MS / 1000} seconds`
    return saw
  }
  if (saw.status >= 400) return saw
  const orTimeout = (error) => {
    if (!isTimeout(error)) throw error
    return false
  }
  const heading = page.locator('h1').filter({ hasNotText: CRASHED, visible: true }).first()
  await heading.waitFor({ timeout: HEADING_MS }).catch(orTimeout)
  await page.waitForLoadState('load', { timeout: LOAD_MS }).catch(orTimeout)
  await page.waitForTimeout(SETTLE_MS)
  // Asked again at the end: a page can show its heading and crash a moment later.
  saw.heading = await heading.isVisible()
  return saw
}

/** Whether the same browser gets through to Cloudflare, which answers this address before our code runs. */
async function reachesCloudflare(browser, base) {
  const page = await browser.newPage()
  try {
    return (await page.goto(`${base}/cdn-cgi/trace`, { timeout: 15_000 }))?.status() === 200
  } catch {
    return false
  } finally {
    await page.close()
  }
}

/** One page: { path, state: 'fine' | 'broken' | 'unclear', why }. */
export async function lookAtPage(browser, base, path) {
  // Every page starts with nothing cached, as for a new visitor. The time zone
  // keeps the consent banner away (playwright.config.ts).
  const context = await browser.newContext({ reducedMotion: 'reduce', timezoneId: 'America/Los_Angeles' })
  try {
    const saw = await visit(await context.newPage(), base + path, base)
    const why = faults(saw, base).join('; ')
    if (!why) return { path, state: 'fine', why }
    if (saw.turnedAway) return { path, state: 'unclear', why: `Cloudflare's flood guard or bot check stopped our check (${why})` }
    if (!(await reachesCloudflare(browser, base))) return { path, state: 'unclear', why: `our check could not reach Cloudflare at all (${why})` }
    return { path, state: 'broken', why }
  } catch (error) {
    return { path, state: 'unclear', why: `our check itself failed: ${firstLine(error)}` }
  } finally {
    await context.close().catch(() => {})
  }
}

/** One round, one page after another: the flood guard blocks an address after 100 requests in 10 seconds. */
export async function lookAtLiveSite(base, paths) {
  const { chromium } = await import('@playwright/test')
  const browser = await chromium.launch({ args: ['--mute-audio'] })
  try {
    const pages = []
    for (const path of paths) {
      const page = await lookAtPage(browser, base, path)
      console.log(`${page.state.padEnd(7)} ${path} ${page.why}`)
      pages.push(page)
    }
    return pages
  } finally {
    await browser.close()
  }
}

/**
 * Two rounds, the second only for the pages the first was not happy with.
 * A page counts as broken when it is broken in both.
 */
export async function lookTwice(look, sleep) {
  const first = await look(PAGES)
  const failed = first.filter((page) => page.state !== 'fine')
  if (failed.length === 0) return []
  console.log('Looking again in a minute.')
  await sleep(ROUND_GAP_MS)
  const second = await look(failed.map((page) => page.path))
  return failed.map((before, i) => {
    const after = second[i]
    if (before.state === 'broken' && after.state === 'broken') return after
    if (after.state === 'fine') return { ...before, state: 'recovered' }
    return { ...after, state: 'unclear' }
  })
}
