import { after, NextRequest, NextResponse } from 'next/server'
import { cardMessageSchema } from '@/lib/validations/card'
import { logger } from '@/lib/logger'
import { checkRateLimit, getClientIp, rateLimitIpKey, type RateLimitResult } from '@/lib/security/rateLimiter'
import { verifyTurnstile } from '@/lib/security/turnstile'
import { validateRequestSize, parseJsonBody } from '@/lib/security/validation'
import { sendCardMessage } from '@/lib/email/card'
import { placeFrom } from '@/lib/game/stats'
import { countContactSent } from '@/lib/analyticsStore'
import { analyticsDb } from '@/lib/db'
import { CARD } from '@/lib/card'
import { alertCause, alertOwner } from '@/lib/sentry/alert'

/**
 * POST /api/card - "Send me yours" on the networking card (/card).
 *
 * The contact form's layers, in the same order (app/api/contact/route.ts):
 * size and JSON content type, the schema (honeypot included), Turnstile, the
 * per-IP limit, which it shares with the contact form, and a site-wide daily
 * limit of its own. Then one email to the owner (lib/email/card.ts): no
 * auto-reply, so no per-recipient limit, and nothing stored.
 */
async function countSent() {
  const db = await analyticsDb()
  if (db) await countContactSent(db)
}

export async function POST(request: NextRequest) {
  try {
    const bodyText = await request.text()
    const size = validateRequestSize(bodyText)
    if (!size.success) return NextResponse.json({ error: size.error }, { status: size.statusCode })

    if (!request.headers.get('content-type')?.toLowerCase().startsWith('application/json')) {
      return NextResponse.json({ error: 'Expected a JSON request.' }, { status: 415 })
    }

    const parsed = parseJsonBody(bodyText)
    if (!parsed.success) return NextResponse.json({ error: parsed.error }, { status: parsed.statusCode })

    const validation = cardMessageSchema.safeParse(parsed.data)
    if (!validation.success) {
      return NextResponse.json({ error: 'Please check your name, and add an email address or a phone number, then try again.' }, { status: 400 })
    }
    const message = validation.data

    const clientIp = getClientIp(request.headers)
    if (!(await verifyTurnstile(message.turnstile, clientIp))) {
      return NextResponse.json({ error: 'Verification failed. Please refresh the page and try again.' }, { status: 400 })
    }

    const ipLimit = await checkRateLimit('ip', rateLimitIpKey(clientIp))
    if (!ipLimit.allowed) return rateLimitResponse(ipLimit)

    const globalLimit = await checkRateLimit('card-global', 'all')
    if (!globalLimit.allowed) {
      if (globalLimit.reason === 'limited') alertOwner("The card's message form reached its daily limit and is turning people away", { level: 'warning' })
      return rateLimitResponse(globalLimit)
    }

    const { country } = placeFrom(request.headers)
    const sent = await sendCardMessage(message, { country })
    if (!sent.success) return NextResponse.json({ error: sent.error }, { status: 500 })

    after(countSent)
    return NextResponse.json({ message: 'Sent' }, { status: 200 })
  } catch (error) {
    logger.error('❌ Card message error:', error)
    alertOwner("The card's message form is failing", { cause: alertCause(error) })
    return NextResponse.json({ error: 'Failed to send. Please try again.' }, { status: 500 })
  }
}

function rateLimitResponse(result: Exclude<RateLimitResult, { allowed: true }>) {
  return NextResponse.json(
    {
      error:
        result.reason === 'unavailable'
          ? `This form is unavailable right now. Please email me at ${CARD.email}.`
          : `Too many messages from here for now. Please try again later, or email me at ${CARD.email}.`,
      type: result.reason === 'unavailable' ? 'unavailable' : 'rate_limit',
    },
    { status: result.reason === 'unavailable' ? 503 : 429 }
  )
}
