// Security response headers for every route, consumed by next.config.mjs.
// Plain ESM (not TypeScript) so next.config.mjs can import it directly.

const GOOGLE_ANALYTICS = [
  'https://www.googletagmanager.com',
  'https://*.google-analytics.com',
  'https://*.analytics.google.com',
  // GA4 also posts some hits to www.google.com/g/collect (seen under Consent Mode).
  'https://www.google.com',
]
const TURNSTILE = 'https://challenges.cloudflare.com'
// The live corner player (components/live/): Twitch's embed, and YouTube's
// privacy-enhanced (no-cookie) embed. X has no live player; it gets a card.
const LIVE_PLAYERS = ['https://player.twitch.tv', 'https://www.youtube-nocookie.com']

// Reader comments (components/blog/Comments.tsx): giscus's script, loaded only near the comments,
// its frame, and the default.css that client.js links into the page (style-src, found by looking
// at the console on a real build: the stylesheet was blocked without it).
const GISCUS = 'https://giscus.app'

// An X post in a blog post: its avatars, photos and video posters come from
// pbs.twimg.com. The card is rendered on the server, so no X script, frame or
// connection is needed. Only a card with "Autoplay video" on plays a video, an MP4
// from video.twimg.com (lib/tweet-video.ts), which is the one media-src allowance.
const X_MEDIA = { images: 'https://pbs.twimg.com', video: 'https://video.twimg.com' }

// Cloudflare Web Analytics (components/WebAnalytics.tsx): the beacon script,
// and the endpoint it reports to.
// https://developers.cloudflare.com/web-analytics/
const WEB_ANALYTICS = { script: 'https://static.cloudflareinsights.com', connect: 'https://cloudflareinsights.com' }

// A desktop app's live demo on its build page (components/builds/demos/wasm/): the app's real window
// built for the browser at each release, from our own R2 bucket. The page imports its module (script),
// reads its manifest and WebAssembly (connect), shows its poster (img), and compiles the WebAssembly,
// which needs 'wasm-unsafe-eval' (WebAssembly only, not JavaScript eval).
const DEMO_PACKS = 'https://demos.n8builds.dev'

/**
 * Sentry's CSP report endpoint for a DSN, or null if the DSN is missing or
 * malformed. https://docs.sentry.io/platforms/javascript/security-policy-reporting/
 * @param {string | undefined} dsn
 * @returns {string | null}
 */
export function sentryCspReportUri(dsn) {
  if (!dsn) return null
  try {
    const url = new URL(dsn)
    const projectId = url.pathname.replace(/^\//, '')
    if (!url.username || !/^\d+$/.test(projectId)) return null
    return `${url.protocol}//${url.host}/api/${projectId}/security/?sentry_key=${url.username}`
  } catch {
    return null
  }
}

/**
 * Build the Content-Security-Policy.
 *
 * Scripts allow 'unsafe-inline' because App Router pages ship inline RSC
 * payload scripts (self.__next_f.push) whose content differs per page and build.
 * Hashes can't live in static headers, and nonces would force every page to
 * render dynamically. Everything else is locked down: no plugins, no <base>
 * hijacking, no framing, forms post only to us, and every external origin is
 * listed explicitly.
 *
 * @param {{ dev?: boolean, reportUri?: string | null }} options
 * @returns {string}
 */
export function buildContentSecurityPolicy({ dev = false, reportUri = null } = {}) {

  const directives = {
    'default-src': ["'self'"],
    // React Refresh needs eval in `next dev` only.
    'script-src': ["'self'", "'unsafe-inline'", "'wasm-unsafe-eval'", ...(dev ? ["'unsafe-eval'"] : []), TURNSTILE, GISCUS, 'https://www.googletagmanager.com', WEB_ANALYTICS.script, DEMO_PACKS],
    // Inline style attributes come from Motion and next/font.
    'style-src': ["'self'", "'unsafe-inline'", GISCUS],
    'img-src': [
      "'self'",
      'data:',
      'blob:',
      'https://cdn.sanity.io',
      // Avatars, photos and video posters in an embedded X post (components/blog/tweet-card.tsx).
      X_MEDIA.images,
      ...GOOGLE_ANALYTICS,
      DEMO_PACKS,
    ],
    'font-src': ["'self'", 'data:'],
    // Sentry posts to the same-origin /monitoring tunnel; dev HMR uses a websocket.
    // video.twimg.com: the autoplaying X post card reads its video file with fetch, without a
    // Referer, because X's video host refuses a <video> request that carries ours (tweet-video.tsx).
    'connect-src': ["'self'", X_MEDIA.video, TURNSTILE, ...GOOGLE_ANALYTICS, WEB_ANALYTICS.connect, DEMO_PACKS, ...(dev ? ['ws:'] : [])],
    'frame-src': [TURNSTILE, GISCUS, ...LIVE_PLAYERS],
    // Sentry Session Replay compresses in a blob: worker.
    'worker-src': ["'self'", 'blob:'],
    'media-src': ["'self'", 'blob:', X_MEDIA.video],
    'manifest-src': ["'self'"],
    'object-src': ["'none'"],
    'base-uri': ["'self'"],
    'form-action': ["'self'"],
    'frame-ancestors': ["'none'"],
  }

  const policy = Object.entries(directives).map(([name, values]) => `${name} ${values.join(' ')}`)
  if (reportUri) policy.push(`report-uri ${reportUri}`, 'report-to csp')
  return policy.join('; ')
}

/**
 * @param {{ dev?: boolean, sentryDsn?: string }} options
 * @returns {{ key: string, value: string }[]}
 */
export function securityHeaders({ dev = false, sentryDsn } = {}) {
  const reportUri = sentryCspReportUri(sentryDsn)

  return [
    { key: 'Content-Security-Policy', value: buildContentSecurityPolicy({ dev, reportUri }) },
    // Two years, as Vercel sent it; no preload (docs/DECISIONS.md, Operations).
    // public/_headers sends the same for files served straight from the assets.
    ...(dev ? [] : [{ key: 'Strict-Transport-Security', value: 'max-age=63072000' }]),
    ...(reportUri ? [{ key: 'Reporting-Endpoints', value: `csp="${reportUri}"` }] : []),
    { key: 'X-Frame-Options', value: 'DENY' },
    { key: 'X-Content-Type-Options', value: 'nosniff' },
    { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
    // Turnstile runs in an iframe, not a popup, so isolating our browsing
    // context group costs nothing.
    { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
    {
      key: 'Permissions-Policy',
      value: [
        'camera=()',
        'microphone=()',
        'geolocation=()',
        'payment=()',
        'usb=()',
        'serial=()',
        'hid=()',
        'midi=()',
        'magnetometer=()',
        'display-capture=()',
        'browsing-topics=()',
      ].join(', '),
    },
  ]
}
