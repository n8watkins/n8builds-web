import { generateRegistrationOptions, verifyRegistrationResponse, type RegistrationResponseJSON } from '@simplewebauthn/server'
import type { NextRequest } from 'next/server'
import { RP_NAME, hasSession, json, passkeyLimit, readChallenge, readJson, rememberChallenge, spendChallenge, startSession } from '@/lib/card-app-server'
import { CardPasskeys, relyingParty } from '@/lib/card-passkeys'
import { isEnrollCode } from '@/lib/card-token'
import { waitlistDb } from '@/lib/db'
import { logger } from '@/lib/logger'

export const dynamic = 'force-dynamic'

/**
 * POST /api/card/passkey/register: adds a passkey that unlocks the card app,
 * in two steps (`{ step: 'options' }`, then `{ step: 'verify', response }`).
 * Both need the one-time enrollment code (CARD_ENROLL_CODE), and once any
 * passkey exists also a valid card session: the code alone adds only the first
 * one. A passkey added starts a session at once.
 */
export async function POST(request: NextRequest) {
  const limited = await passkeyLimit(request, 'register')
  if (limited) return limited
  const body = await readJson(request)
  if ('refused' in body) return body.refused
  const { step, code, response } = body.data
  // One answer for a wrong code, a site where enrollment is off, and a code
  // alone once a passkey exists, so none of them is told apart.
  const refused = () => json({ error: 'That code is not right.' }, 403)
  if (!(await isEnrollCode(code))) return refused()

  const db = await waitlistDb()
  if (!db) return json({ error: 'Unavailable.' }, 503)
  const passkeys = new CardPasskeys(db)
  const { rpID, origin } = relyingParty(request.url)

  // The code alone adds only the first passkey; after that, another phone is
  // added from an unlocked app (a valid session) with the code as well.
  if ((await passkeys.count()) > 0 && !(await hasSession(request))) return refused()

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
