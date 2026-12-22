import { generateAuthenticationOptions, verifyAuthenticationResponse, type AuthenticationResponseJSON } from '@simplewebauthn/server'
import type { NextRequest } from 'next/server'
import { json, passkeyLimit, readChallenge, readJson, rememberChallenge, spendChallenge, startSession } from '@/lib/card-app-server'
import { CardPasskeys, relyingParty } from '@/lib/card-passkeys'
import { waitlistDb } from '@/lib/db'
import { logger } from '@/lib/logger'

export const dynamic = 'force-dynamic'

/**
 * POST /api/card/passkey/login: unlocks the card app with a passkey added
 * through /api/card/passkey/register, in two steps (`{ step: 'options' }`, then
 * `{ step: 'verify', response }`). A good passkey starts a 30-day session.
 */
export async function POST(request: NextRequest) {
  const limited = await passkeyLimit(request, 'login')
  if (limited) return limited
  const body = await readJson(request)
  if ('refused' in body) return body.refused
  const { step, response } = body.data

  const db = await waitlistDb()
  if (!db) return json({ error: 'Unavailable.' }, 503)
  const passkeys = new CardPasskeys(db)
  const { rpID, origin } = relyingParty(request.url)

  if (step === 'options') {
    // Discoverable passkeys: the phone offers the one it holds, so no list of ids is sent.
    const options = await generateAuthenticationOptions({ rpID, userVerification: 'required' })
    const answer = json(options)
    if (!(await rememberChallenge(answer, 'login', options.challenge))) return json({ error: 'Unavailable.' }, 503)
    return answer
  }

  if (step === 'verify') {
    const refused = () => spendChallenge(json({ error: 'That passkey did not unlock the card.' }, 403))
    const expectedChallenge = await readChallenge(request, 'login')
    const id = (response as { id?: unknown } | undefined)?.id
    if (!expectedChallenge || typeof id !== 'string') return refused()
    const credential = await passkeys.get(id)
    if (!credential) return refused()
    try {
      const { verified, authenticationInfo } = await verifyAuthenticationResponse({
        response: response as AuthenticationResponseJSON,
        expectedChallenge,
        expectedOrigin: origin,
        expectedRPID: rpID,
        credential,
        requireUserVerification: true,
      })
      if (!verified) return refused()
      await passkeys.used(credential.id, authenticationInfo.newCounter)
    } catch (error) {
      logger.warn('Card passkey unlock refused:', error instanceof Error ? error.message : error)
      return refused()
    }
    const answer = spendChallenge(json({ ok: true }))
    if (!(await startSession(answer))) return json({ error: 'Unavailable.' }, 503)
    return answer
  }

  return json({ error: 'Unknown step.' }, 400)
}
