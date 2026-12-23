/**
 * The developer portfolio's contact form posts here from its own origin, so it
 * shares this form's checks, limits and emails instead of having a copy. Only
 * this exact origin is answered across sites; the form on n8builds.dev is
 * same-origin and needs none of this.
 */
export const PORTFOLIO_ORIGIN = 'https://portfolio.n8builds.dev'

/** The hostname a Turnstile token from that origin was issued on. */
export const PORTFOLIO_HOSTNAME = new URL(PORTFOLIO_ORIGIN).hostname

/** Goes in front of the topic, so the owner sees in the subject which site a message came from. */
export const PORTFOLIO_TOPIC_PREFIX = '[Portfolio] '

/** The headers that let the portfolio's page read an answer. */
export const portfolioCorsHeaders = { 'Access-Control-Allow-Origin': PORTFOLIO_ORIGIN, Vary: 'Origin' }
