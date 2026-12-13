import { defineConfig, devices } from '@playwright/test'
import { E2E_ACCESS, E2E_BASE_URL, E2E_CARD_PHONES, E2E_PORT, E2E_REMOTE_URL } from './tests/e2e-env'

/**
 * Playwright runs against a production build (`next build && next start`) in
 * CONTACT_TEST_MODE, with Cloudflare's always-pass Turnstile test keys. Nothing
 * here reads .env.local: no email is sent, Sentry is off, and analytics uses a
 * made-up GA ID.
 *
 * Projects:
 * - api:      contact API tests (no browser)
 * - chromium: every browser test (pages, accessibility, the contact form...)
 * - firefox / webkit / mobile: the same browser tests
 *
 * CI runs them by tier (tests/e2e/README.md): a pull request runs @smoke and
 * the specs of the areas it changes (tests/e2e/areas.json) on chromium and
 * their @cross-browser tests on the other projects (all of them when it
 * changes a shared file), a push to main the @smoke tests on chromium, and
 * the nightly run everything everywhere.
 */
// No test run is ever heard (the dino game has music): the browsers get no
// sound device (under WSLg every Linux process, headless browsers included,
// plays through the Windows speakers via PULSE_SERVER), and Chromium is muted.
process.env.PULSE_SERVER = 'unix:/nonexistent'
const MUTED = { args: ['--mute-audio'] }

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  // Retries hide flakiness; fix flaky tests instead.
  retries: 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : [['list'], ['html', { open: 'never' }]],

  use: {
    baseURL: E2E_BASE_URL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    // A fixed time zone outside the ones asked about analytics consent, so the
    // consent banner (lib/consent.ts) never shows unless a spec asks for it.
    timezoneId: 'America/Los_Angeles',
  },

  projects: [
    { name: 'api', testMatch: /api\/.*\.spec\.ts/ },
    // Chromium runs muted: the dino game's music (tests/e2e/dino-music.spec.ts)
    // must never sound out loud on a developer's machine.
    { name: 'chromium', testIgnore: /api\//, use: { ...devices['Desktop Chrome'], launchOptions: MUTED } },
    // Firefox applies stale-while-revalidate to pages: `next start` serves the
    // prerendered ones with s-maxage and stale-while-revalidate, so a second
    // goto() to a URL shows the cached page and then refetches it in the
    // background, and Playwright waits for that refetch as a navigation that
    // never finishes ("waiting for ... navigation to finish", 2026-11-03).
    // Production on Vercel doesn't send those headers to browsers.
    {
      name: 'firefox',
      testIgnore: /api\//,
      use: {
        ...devices['Desktop Firefox'],
        launchOptions: { firefoxUserPrefs: { 'network.http.stale_while_revalidate.enabled': false } },
      },
    },
    { name: 'webkit', testIgnore: /api\//, use: { ...devices['Desktop Safari'] } },
    { name: 'mobile-chrome', testIgnore: /api\//, use: { ...devices['Pixel 7'], launchOptions: MUTED } },
    { name: 'mobile-safari', testIgnore: /api\//, use: { ...devices['iPhone 14'] } },
  ],

  webServer: E2E_REMOTE_URL
    ? undefined
    : {
        // E2E_SKIP_BUILD=1 reuses an existing test build instead of rebuilding.
        // The local D1 databases (.wrangler/state) get every migration first.
        command: process.env.E2E_SKIP_BUILD
          ? `npm run db:migrate:local && npx next start -p ${E2E_PORT}`
          : `npm run db:migrate:local && npm run build && npx next start -p ${E2E_PORT}`,
        url: `${E2E_BASE_URL}/api/health`,
        reuseExistingServer: !process.env.CI,
        timeout: 300_000,
        env: {
          CONTACT_TEST_MODE: '1',
          // Fake live answers (lib/live.ts): offline unless a test picks a
          // scenario with the n8-live-test cookie.
          LIVE_TEST_MODE: '1',
          // High enough that the suite never trips the site-wide cap; the cap
          // itself is covered by unit tests.
          CONTACT_DAILY_LIMIT: '100000',
          NEWSLETTER_DAILY_LIMIT: '100000',
          NEXT_PUBLIC_TURNSTILE_SITE_KEY: '1x00000000000000000000AA',
          TURNSTILE_SECRET_KEY: '1x0000000000000000000000000000000AA',
          NEXT_PUBLIC_SITE_URL: 'https://n8builds.dev',
          NEXT_PUBLIC_SANITY_PROJECT_ID: 'abgyc32w',
          // Signs the Sanity webhook in tests/e2e/api/sanity-revalidate.spec.ts.
          SANITY_WEBHOOK_SECRET: 'e2e-sanity-webhook-secret',
          // The build log reads its recorded GitHub fixture, never live GitHub.
          BUILD_LOG_FIXTURE: '1',
          GITHUB_TOKEN: '',
          // A made-up GA ID (not the real property), so the consent banner and the
          // GA loader are built and tested (tests/e2e/consent.spec.ts).
          NEXT_PUBLIC_GA_ID: 'G-E2ETEST000',
          // Explicitly blank so values in .env.local can't leak into test builds.
          NEXT_PUBLIC_SENTRY_DSN: '',
          SENTRY_DSN: '',
          SENTRY_AUTH_TOKEN: '',
          TWITCH_CLIENT_ID: '',
          TWITCH_CLIENT_SECRET: '',
          YOUTUBE_API_KEY: '',
          LIVE_YOUTUBE_VIDEO_ID: '',
          // The card's numbers (lib/card-phone.ts), fake ones from the 555-01xx range kept for fiction.
          // tests/e2e/card-phone.spec.ts checks the personal one never reaches the public pages or the build.
          CARD_PHONE_BUSINESS: E2E_CARD_PHONES.business,
          CARD_PHONE_PERSONAL: E2E_CARD_PHONES.personal,
          // Cloudflare Access for /card/show (lib/cloudflare-access.ts): the spec serves its own keys
          // from the test server (app/api/test/access) and signs its own tokens.
          CF_ACCESS_TEAM_DOMAIN: E2E_ACCESS.teamDomain,
          CF_ACCESS_AUD: E2E_ACCESS.aud,
          // Test mode is (deliberately) ignored on a deployed site, which sets APP_ENV.
          APP_ENV: '',
        },
      },
})
