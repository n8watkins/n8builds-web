import { after, NextRequest, NextResponse } from 'next/server'
import { contactFormSchema, QUOTE_KIND, quoteRequestSchema } from '@/lib/validations/contact'
import { logger } from '@/lib/logger'
import {
  checkRateLimit,
  getClientIp,
  rateLimitIpKey,
  recipientKey,
  type RateLimitResult,
} from '@/lib/security/rateLimiter'
import { verifyTurnstile } from '@/lib/security/turnstile'
import { validateRequestSize, parseJsonBody } from '@/lib/security/validation'
import { sendContactEmails } from '@/lib/email/sender'
import { sendQuoteEmail } from '@/lib/email/quote'
import { placeFrom } from '@/lib/game/stats'
import { countContactSent } from '@/lib/analyticsStore'
import { analyticsDb } from '@/lib/db'
import { alertCause, alertOwner } from '@/lib/sentry/alert'
import {
  PORTFOLIO_HOSTNAME,
  PORTFOLIO_ORIGIN,
  PORTFOLIO_TOPIC_PREFIX,
  portfolioCorsHeaders,
} from '@/lib/security/contactSite'

const DIRECT_EMAIL = 'contact@n8builds.dev'

/**
 * POST /api/contact - Handle contact form submissions
 *
 * SECURITY LAYERS (in order). Every check that costs nothing runs before the
 * first rate-limit counter, so junk requests never reach the Durable Objects:
 * 1. Request size validation (10KB limit) and a JSON content type, which
 *    also rules out cross-site "simple" form posts
 * 2. Input validation (Zod schema, which also requires the hidden honeypot
 *    field to be empty)
 * 3. Cloudflare Turnstile verification
 * 4. Per-IP rate limit (5/hour; IPv6 counted per /64)
 * 5. The form's own site-wide daily limit
 * 6. Per-recipient auto-reply limit (1/day per address), so the form can't be
 *    used to mail one third party repeatedly. Over it, the owner notification
 *    still goes out; only the auto-reply is skipped.
 *
 * Then sends the notification email (to site owner) and auto-reply (to submitter).
 *
 * A free site claim from the Tech for Pros card (`kind: 'techforpros-quote'`,
 * its name from when it asked for a quote, still sent by pages already open) is
 * just an email address: it passes the same layers 1 to 5, then only the owner
 * is emailed, with the visitor's address as the reply-to. No auto-reply (so no
 * per-recipient limit) and nothing stored.
 *
 * The developer portfolio's form posts here across sites (lib/security/contactSite.ts):
 * the same layers, with its answers readable by that one origin, its Turnstile
 * tokens accepted only from it, and its topic marked "[Portfolio]".
 */
/** The admin's "messages this month" count, in n8builds-analytics. */
async function countSent() {
  const db = await analyticsDb()
  if (db) await countContactSent(db)
}

/** The preflight a browser sends before the portfolio's JSON post. */
export function OPTIONS(request: NextRequest) {
  if (request.headers.get('origin') !== PORTFOLIO_ORIGIN) return new NextResponse(null, { status: 403 })
  return new NextResponse(null, {
    status: 204,
    headers: {
      ...portfolioCorsHeaders,
      'Access-Control-Allow-Methods': 'POST',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Max-Age': '86400',
    },
  })
}

export async function POST(request: NextRequest) {
  const fromPortfolio = request.headers.get('origin') === PORTFOLIO_ORIGIN
  const response = await handle(request, fromPortfolio)
  if (fromPortfolio) {
    for (const [name, value] of Object.entries(portfolioCorsHeaders)) response.headers.set(name, value)
  }
  return response
}

async function handle(request: NextRequest, fromPortfolio: boolean) {
  logger.info('🚀 Contact API called')

  try {
    // STEP 1: Request size and type
    const bodyText = await request.text()
    const sizeValidation = validateRequestSize(bodyText)

    if (!sizeValidation.success) {
      return NextResponse.json(
        { error: sizeValidation.error },
        { status: sizeValidation.statusCode }
      )
    }

    if (!request.headers.get('content-type')?.toLowerCase().startsWith('application/json')) {
      return NextResponse.json({ error: 'Expected a JSON request.' }, { status: 415 })
    }

    // STEP 2: Input validation
    const parseResult = parseJsonBody(bodyText)
    if (!parseResult.success) {
      return NextResponse.json(
        { error: parseResult.error },
        { status: parseResult.statusCode }
      )
    }

    const body = parseResult.data as { kind?: unknown } | null
    const isQuote = typeof body === 'object' && body !== null && body.kind === QUOTE_KIND
    const validation = isQuote ? quoteRequestSchema.safeParse(body) : contactFormSchema.safeParse(body)
    if (!validation.success) {
      // Security: don't expose detailed validation errors. The one exception is a
      // missing topic (required since 2026-12-13): a page cached from before then
      // still shows it as optional, so it gets a message saying what to fix.
      const missingTopic = !isQuote && validation.error.issues.some((i) => i.path[0] === 'topic')
      return NextResponse.json(
        {
          error: missingTopic
            ? 'Please add a topic, a few words on what your message is about.'
            : 'Invalid form data. Please check your inputs and try again.',
        },
        { status: 400 }
      )
    }
    const validatedData = validation.data
    logger.info('✅ Validation passed')

    // STEP 3: Cloudflare Turnstile
    const clientIp = getClientIp(request.headers)
    const isTurnstileValid = await verifyTurnstile(
      validatedData.turnstile,
      clientIp,
      fromPortfolio ? PORTFOLIO_HOSTNAME : undefined
    )
    if (!isTurnstileValid) {
      return NextResponse.json(
        { error: 'Verification failed. Please refresh the page and try again.' },
        { status: 400 }
      )
    }

    // STEP 4: Per-IP rate limit
    const ipLimit = await checkRateLimit('ip', rateLimitIpKey(clientIp))
    if (!ipLimit.allowed) {
      logger.info('❌ Per-IP rate limit:', ipLimit.reason)
      return rateLimitResponse(ipLimit)
    }

    // STEP 5: Site-wide daily limit
    const globalLimit = await checkRateLimit('global', 'all')
    if (!globalLimit.allowed) {
      logger.warn('❌ Site-wide contact limit:', globalLimit.reason)
      if (globalLimit.reason === 'limited') alertOwner('The contact form reached its daily limit and is turning people away', { level: 'warning' })
      return rateLimitResponse(globalLimit)
    }

    // A free site claim: the owner's email only.
    if ('kind' in validatedData) {
      const { country } = placeFrom(request.headers)
      const sent = await sendQuoteEmail(validatedData.email, { country })
      if (!sent.success) return NextResponse.json({ error: sent.error }, { status: 500 })
      after(countSent)
      logger.info('🎉 Free site claim sent')
      return NextResponse.json({ message: 'Claim sent!' }, { status: 200 })
    }

    // STEP 6: Per-recipient auto-reply limit
    const recipientLimit = await checkRateLimit('recipient', recipientKey(validatedData.email))
    const autoReply = recipientLimit.allowed
    if (!autoReply) logger.warn('⚠️ Skipping auto-reply:', recipientLimit.reason)

    // STEP 7: Send emails
    // The owner's notification shows the sender's country (never the IP).
    const { country } = placeFrom(request.headers)
    const message = fromPortfolio
      ? { ...validatedData, topic: PORTFOLIO_TOPIC_PREFIX + validatedData.topic }
      : validatedData
    const source = fromPortfolio ? 'portfolio' : 'site'
    const emailResult = await sendContactEmails(message, { autoReply, country, source })

    if (!emailResult.success) {
      return NextResponse.json(
        { error: emailResult.error },
        { status: 500 }
      )
    }

    // The admin's "messages this month" count; after the response, never blocking it.
    after(countSent)

    logger.info('🎉 Contact form submission successful!')
    return NextResponse.json(
      { message: 'Message sent successfully!' },
      { status: 200 }
    )

  } catch (error) {
    logger.error('❌ Contact form submission error:', error)
    alertOwner('The contact form is failing', { cause: alertCause(error) })
    return NextResponse.json(
      { error: 'Failed to send message. Please try again.' },
      { status: 500 }
    )
  }
}

function rateLimitResponse(result: Exclude<RateLimitResult, { allowed: true }>) {
  if (result.reason === 'unavailable') {
    return NextResponse.json(
      {
        error: `The contact form is temporarily unavailable. Please email me directly at ${DIRECT_EMAIL}.`,
        type: 'unavailable',
      },
      { status: 503 }
    )
  }

  return NextResponse.json(
    {
      error: `Your message didn't go through due to our submission limit. Please try again later, or reach out directly at ${DIRECT_EMAIL} - I'd love to hear from you!`,
      type: 'rate_limit',
    },
    { status: 429 }
  )
}
