// Shared by playwright.config.ts and the specs. A dedicated port keeps the
// test server from colliding with (or being mistaken for) `npm run dev` on 3737.
// E2E_PORT overrides it so several checkouts can run the suite at once.
export const E2E_PORT = Number(process.env.E2E_PORT) || 3747
// E2E_REMOTE_URL runs the suite against a deployed site instead (no local
// server). That site is in production mode, not test mode, so the specs that
// need test mode (contact sends, live scenarios, the waitlist) fail there by
// design; DEPLOY.md lists the ones to run.
export const E2E_REMOTE_URL = process.env.E2E_REMOTE_URL?.replace(/\/$/, '')
export const E2E_BASE_URL = E2E_REMOTE_URL || `http://localhost:${E2E_PORT}`

// The networking card's numbers in the test server (lib/card-phone.ts): fake,
// from the 555-01xx range set aside for fiction.
export const E2E_CARD_PHONES = { business: '+15555550100', personal: '+15555550199' } as const

// The card's secrets in the test server (lib/card-token.ts), made up for the
// tests. The specs sign their own card tokens with the same key. A server
// started by hand for E2E_REMOTE_URL needs these values too.
export const E2E_CARD_ENV = {
  CARD_PHONE_BUSINESS: E2E_CARD_PHONES.business,
  CARD_PHONE_PERSONAL: E2E_CARD_PHONES.personal,
  CARD_TOKEN_KEY: 'e2e-card-token-key-not-a-secret',
  CARD_SESSION_KEY: 'e2e-card-session-key-not-a-secret',
  CARD_ENROLL_CODE: 'e2e-card-enroll-code-not-a-secret',
} as const

// A successful contact-form send chains a real Cloudflare script load, a
// Turnstile token, the API call, and the success transition. That takes longer
// than Playwright's default 5s on a loaded CI runner.
export const SEND_TIMEOUT = 15_000
