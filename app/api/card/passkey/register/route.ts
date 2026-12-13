import { generateRegistrationOptions, verifyRegistrationResponse, type RegistrationResponseJSON } from '@simplewebauthn/server'
import type { NextRequest } from 'next/server'
import { RP_NAME, json, readChallenge, readJson, rememberChallenge, spendChallenge, startSession } from '@/lib/card-app-server'
import { CardPasskeys, relyingParty } from '@/lib/card-passkeys'
import { isEnrollCode } from '@/lib/card-token'
import { waitlistDb } from '@/lib/db'
import { logger } from '@/lib/logger'

export const dynamic = 'force-dynamic'

/**
 * POST /api/card/passkey/register: adds a passkey that unlocks the card app,
 * in two steps (`{ step: 'options' }`, then `{ step: 'verify', response }`).
 * Both need the one-time enrollment code (CARD_ENROLL_CODE), so only the owner
 * can add one; a passkey added starts a session at once.
 */
export async function POST(request: NextRequest) {
  const body = await readJson(request)
  if ('refused' in body) return body.refused
  const { step, code, response } = body.data
  // One answer for a wrong code and for a site where enrollment is off, so neither is told apart.
  if (!(await isEnrollCode(code))) return json({ error: 'That code is not right.' }, 403)

  const db = await waitlistDb()
  if (!db) return json({ error: 'Unavailable.' }, 503)
  const passkeys = new CardPasskeys(db)
  const { rpID, origin } = relyingParty(request.url)

  if (step === 'options') {
    const existing = await passkeys.list()
    const options = await generateRegistrationOptions({
      rpName: RP_NAME,
      rpID,
      userName: 'owner',
      userDisplayName: RP_NAME,
      attestationType: 'none',
      excludeCredentials: existing.map((c) => ({ id: c.id, transports: c.transports })),
      authenticatorSelection: { residentKey: 'required', userVerification: 'required' },
    })
    const answer = json(options)
    if (!(await rememberChallenge(answer, 'register', options.challenge))) return json({ error: 'Unavailable.' }, 503)
    return answer
  }

  if (step === 'verify') {
    const expectedChallenge = await readChallenge(request, 'register')
    if (!expectedChallenge) return spendChallenge(json({ error: 'That took too long. Please try again.' }, 400))
    try {
      const { verified, registrationInfo } = await verifyRegistrationResponse({
        response: response as RegistrationResponseJSON,
        expectedChallenge,
        expectedOrigin: origin,
        expectedRPID: rpID,
        requireUserVerification: true,
      })
      if (!verified || !registrationInfo) return spendChallenge(json({ error: 'The passkey was not accepted.' }, 400))
      await passkeys.add(registrationInfo.credential)
    } catch (error) {
      logger.warn('Card passkey registration refused:', error instanceof Error ? error.message : error)
      return spendChallenge(json({ error: 'The passkey was not accepted.' }, 400))
    }
    const answer = spendChallenge(json({ ok: true }))
    if (!(await startSession(answer))) return json({ error: 'Unavailable.' }, 503)
    return answer
  }

  return json({ error: 'Unknown step.' }, 400)
}
