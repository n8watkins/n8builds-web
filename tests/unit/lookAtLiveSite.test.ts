// After a deploy a real browser opens the main pages, and an update is undone only for
// something the site itself served (scripts/look-at-live-site.mjs). The browser here is a
// stand-in that replays what Chromium reports; no network.
import { EventEmitter } from 'node:events'
import { readFileSync } from 'node:fs'
import { describe, expect, it, vi } from 'vitest'
import { TUNNEL_PATH } from '@/lib/sentry/tunnel'
import { CRASHED, PAGES, ROUND_GAP_MS, isOurs, lookAtPage, lookTwice } from '@/scripts/look-at-live-site.mjs'

const BASE = 'https://n8builds.dev'

type Reply = { url: string; status?: number; type?: string; headers?: Record<string, string>; failed?: string }
type Heading = { text: string; hidden?: boolean }
type Site = {
  /** What the page itself answers; `open` is the error Chromium gives instead of opening it. */
  status?: number
  headers?: Record<string, string>
  open?: string
  /** The page's h1s, and what they turn into once it has loaded. */
  headings?: Heading[]
  later?: Heading[]
  replies?: Reply[]
  /** Uncaught errors: the file each was thrown in. */
  thrown?: { text: string; url?: string; frames?: string[] }[]
  /** What Cloudflare's own address answers; 0 means no way through. */
  trace?: number
  crash?: boolean
}

const timeout = () => Object.assign(new Error('Timeout exceeded'), { name: 'TimeoutError' })

function browserFor(site: Site) {
  const open = (path: string) => {
    const page = new EventEmitter()
    const chrome = new EventEmitter()
    const frame = {}
    const reply = ({ url, status = 200, type = 'script', headers = {} }: Reply) =>
      page.emit('response', {
        url: () => url,
        status: () => status,
        headers: () => headers,
        frame: () => frame,
        request: () => ({ isNavigationRequest: () => type === 'document', resourceType: () => type }),
      })
    const headings = site.headings ?? [{ text: 'Builds' }]
    // Playwright's own filters: a text the h1 must not have, and whether it must be visible.
    const filter = ({ hasNotText, visible }: { hasNotText?: RegExp; visible?: boolean }) => {
      const matches = (all: Heading[]) => all.filter((h) => !(hasNotText?.test(h.text) || (visible && h.hidden)))
      return {
        first: () => ({
          waitFor: async () => {
            if (site.crash) throw new Error('Target crashed')
            if (matches(headings).length === 0) throw timeout()
          },
          isVisible: async () => matches(site.later ?? headings).length > 0,
        }),
      }
    }
    return Object.assign(page, {
      mainFrame: () => frame,
      context: () => ({ newCDPSession: async () => Object.assign(chrome, { send: async () => {} }) }),
      goto: async (url: string) => {
        if (url.endsWith('/cdn-cgi/trace')) {
          if (site.trace === 0) throw new Error('net::ERR_CONNECTION_REFUSED')
          return { status: () => site.trace ?? 200 }
        }
        expect(url).toBe(BASE + path)
        if (site.open) throw site.open === 'timeout' ? timeout() : new Error(`page.goto: ${site.open} at ${url}`)
        reply({ url, type: 'document', status: site.status, headers: site.headers })
        for (const r of site.replies ?? []) {
          if (r.failed) page.emit('requestfailed', { url: () => r.url, failure: () => ({ errorText: r.failed }), resourceType: () => r.type ?? 'script' })
          else reply(r)
        }
        for (const t of site.thrown ?? [])
          chrome.emit('Runtime.exceptionThrown', {
            exceptionDetails: { text: 'Uncaught', url: t.url, exception: { description: `${t.text}\n    at x` }, stackTrace: t.frames && { callFrames: t.frames.map((url) => ({ url })) } },
          })
      },
      locator: (selector: string) => {
        expect(selector).toBe('h1')
        return { filter }
      },
      waitForLoadState: async () => {},
      waitForTimeout: async () => {},
      close: async () => {},
    })
  }
  return { newPage: async () => open(''), newContext: async () => ({ newPage: async () => open('/builds'), close: async () => {} }) }
}
const look = (site: Site) => lookAtPage(browserFor(site), BASE, '/builds')

describe('a page is broken when the site itself', () => {
  it.each<[string, Site, RegExp]>([
    ['answers with an error', { status: 500 }, /answered with error 500/],
    ['answers 404', { status: 404 }, /answered with error 404/],
    ['never answers', { open: 'timeout' }, /no answer in 30 seconds/],
    ['sends visitors round in circles', { open: 'net::ERR_TOO_MANY_REDIRECTS' }, /ERR_TOO_MANY_REDIRECTS/],
    ['never shows its main heading', { headings: [] }, /main heading never showed/],
    ['keeps its main heading hidden', { headings: [{ text: 'Builds', hidden: true }] }, /main heading never showed/],
    ['shows the error boundary instead', { headings: [{ text: 'Oops! Something went wrong' }] }, /main heading never showed/],
    ['crashes after showing its heading', { later: [{ text: 'Oops! Something went wrong' }] }, /main heading never showed/],
    [
      'crashes, and Sentry turns away the report of it',
      { headings: [], replies: [{ url: BASE + TUNNEL_PATH, status: 429, type: 'fetch' }] },
      /main heading never showed/,
    ],
    [
      'throws in one of its files',
      { thrown: [{ text: 'TypeError: x is not a function', frames: [`${BASE}/_next/static/chunks/a.js`, 'https://www.googletagmanager.com/gtag.js'] }] },
      /our own code threw "TypeError: x is not a function"/,
    ],
    ['throws in a script inside the page', { thrown: [{ text: 'ReferenceError: __name is not defined', frames: [`${BASE}/builds`] }] }, /__name is not defined/],
    ['has a file that is not JavaScript', { thrown: [{ text: 'SyntaxError: Unexpected token', url: `${BASE}/_next/static/chunks/a.js` }] }, /SyntaxError/],
    ['is missing a script', { replies: [{ url: `${BASE}/_next/static/chunks/a.js`, status: 404 }] }, /own file \/_next\/static\/chunks\/a\.js failed to load \(404\)/],
    ['is missing a stylesheet', { replies: [{ url: `${BASE}/_next/static/chunks/a.css`, status: 404, type: 'stylesheet' }] }, /a\.css failed to load/],
    ['blocks its own script', { replies: [{ url: `${BASE}/a.js`, failed: 'net::ERR_BLOCKED_BY_CSP' }] }, /ERR_BLOCKED_BY_CSP/],
  ])('%s', async (_, site, why) => {
    expect(await look(site)).toEqual({ path: '/builds', state: 'broken', why: expect.stringMatching(why) })
  })
})

describe('a page is fine', () => {
  it.each<[string, Site]>([
    ['when all is well', {}],
    [
      'when another site fails',
      {
        replies: [
          { url: 'https://www.youtube.com/a.js', status: 500 },
          { url: 'https://platform.x.com/w.js', failed: 'net::ERR_FAILED' },
          { url: 'https://demos.n8builds.dev/scribe/a.js', status: 404 },
        ],
      },
    ],
    ["when another site's script throws", { thrown: [{ text: 'Error: gtag', frames: ['https://www.googletagmanager.com/gtag.js', `${BASE}/builds`] }] }],
    ['when nobody can tell whose error it is', { thrown: [{ text: 'Script error.' }] }],
    [
      "when Cloudflare's own script fails or throws",
      {
        replies: [{ url: `${BASE}/cdn-cgi/challenge-platform/a.js`, status: 500 }],
        thrown: [{ text: 'Error', frames: [`${BASE}/cdn-cgi/challenge-platform/a.js`] }],
      },
    ],
    ['when a picture is missing', { replies: [{ url: `${BASE}/og.png`, status: 404, type: 'image' }] }],
    ['when the page called a script off itself', { replies: [{ url: `${BASE}/_next/static/chunks/a.js`, failed: 'net::ERR_ABORTED' }] }],
    ['when only something in the background was turned away', { replies: [{ url: `${BASE}/blog?_rsc=1`, status: 429, type: 'fetch' }] }],
  ])('%s', async (_, site) => {
    expect(await look(site)).toEqual({ path: '/builds', state: 'fine', why: '' })
  })
})

describe('a page is unclear, never broken', () => {
  it.each<[string, Site, RegExp]>([
    ['when the flood guard stopped us', { status: 429 }, /turned our check away/],
    ['when a firewall rule blocked us, which comes without a header', { status: 403 }, /turned our check away/],
    ['when a bot check stopped us', { status: 503, headers: { 'cf-mitigated': 'challenge' } }, /turned our check away/],
    ['when one of its scripts was turned away', { headings: [], replies: [{ url: `${BASE}/_next/static/chunks/a.js`, status: 429 }] }, /turned our check away/],
    ['when its stylesheet was turned away', { replies: [{ url: `${BASE}/_next/static/chunks/a.css`, status: 403, type: 'stylesheet' }] }, /turned our check away/],
    [
      'when our own code throws because its request was turned away',
      {
        replies: [{ url: `${BASE}/api/views`, status: 429, type: 'fetch' }],
        thrown: [{ text: 'Error: 429', frames: [`${BASE}/_next/static/chunks/a.js`] }],
      },
      /turned our check away/,
    ],
    ["when Cloudflare's own address does not answer either", { open: 'timeout', trace: 0 }, /could not reach Cloudflare/],
    ["when Cloudflare's own address answers with an error", { status: 500, trace: 503 }, /could not reach Cloudflare/],
    ['when the browser crashed', { crash: true }, /our check itself failed: Target crashed/],
  ])('%s', async (_, site, why) => {
    expect(await look(site)).toEqual({ path: '/builds', state: 'unclear', why: expect.stringMatching(why) })
  })
})

describe('lookTwice', () => {
  const twice = async (first: Record<string, string>, second: Record<string, string> = {}) => {
    const round = (states: Record<string, string>) => async (paths: string[]) => paths.map((path) => ({ path, state: states[path] ?? 'fine', why: '' }))
    const rounds = vi.fn(round({})).mockImplementationOnce(round(first)).mockImplementationOnce(round(second))
    const sleep = vi.fn(async () => {})
    vi.spyOn(console, 'log').mockImplementation(() => {})
    const pages = await lookTwice(rounds, sleep)
    return { pages: Object.fromEntries(pages.map((p: { path: string; state: string }) => [p.path, p.state])), rounds, sleep }
  }

  it('looks once when every page is fine', async () => {
    const { pages, rounds, sleep } = await twice({})
    expect(pages).toEqual({})
    expect(rounds.mock.calls).toEqual([[PAGES]])
    expect(sleep).not.toHaveBeenCalled()
  })

  it('looks again two minutes later, only at the pages that failed', async () => {
    const { rounds, sleep } = await twice({ '/blog': 'broken' }, { '/blog': 'broken' })
    expect(ROUND_GAP_MS).toBe(120_000)
    expect(sleep.mock.calls).toEqual([[ROUND_GAP_MS]])
    expect(rounds.mock.calls[1]).toEqual([['/blog']])
  })

  it('calls a page broken only when it was broken both times', async () => {
    expect((await twice({ '/': 'broken' }, { '/': 'broken' })).pages).toEqual({ '/': 'broken' })
    expect((await twice({ '/': 'broken' })).pages).toEqual({ '/': 'recovered' })
    expect((await twice({ '/': 'broken' }, { '/': 'unclear' })).pages).toEqual({ '/': 'unclear' })
    expect((await twice({ '/': 'unclear' }, { '/': 'broken' })).pages).toEqual({ '/': 'unclear' })
  })
})

it('looks only at pages that a pull request opens too, and at no single blog post', () => {
  const opened = /STATIC_PAGES = \[(.*)\]/.exec(readFileSync('tests/e2e/pages.spec.ts', 'utf8'))![1]
  for (const path of PAGES) expect(opened).toContain(`'${path}'`)
  expect(PAGES.filter((path: string) => path.startsWith('/blog/'))).toEqual([])
})

it('knows the heading the error boundary shows instead of a page', () => {
  expect(/<h1[^>]*>\s*(.*?)\s*<\/h1>/.exec(readFileSync('components/ErrorBoundary.tsx', 'utf8'))![1]).toMatch(CRASHED)
})

it("counts only this site's own address as ours", () => {
  expect(isOurs(`${BASE}/a.js`, BASE)).toBe(true)
  for (const url of ['', 'about:blank', 'https://demos.n8builds.dev/a.js', 'https://n8builds.dev.evil.com/a.js', `${BASE}/cdn-cgi/a.js`])
    expect(isOurs(url, BASE), url).toBe(false)
})
