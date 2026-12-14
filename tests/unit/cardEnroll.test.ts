import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('server-only', () => ({}))

/**
 * Who may add a passkey to the card app (app/api/card/passkey/register):
 * the enrollment code alone adds only the first one; once one exists, the
 * code needs a valid card session with it. Everything else gets the same 403
 * as a wrong code.
 */

let rows = 0
// The one query the gate makes before the options step reads the list.
const fakeDb = {
  prepare: (sql: string) => ({
    first: async () => (sql.includes('COUNT(*)') ? { n: rows } : null),
    all: async () => ({ results: [] }),
    bind: () => fakeDb.prepare(sql),
    run: async () => ({}),
  }),
}
vi.mock('@/lib/db', () => ({ waitlistDb: async () => fakeDb }))

const { NextRequest } = await import('next/server')
const { POST: register } = await import('@/app/api/card/passkey/register/route')
const { mintSession, SESSION_COOKIE } = await import('@/lib/card-token')

const ENV = {
  CARD_ENROLL_CODE: 'unit-card-enroll-code-0123',
  CARD_SESSION_KEY: 'unit-card-session-key-0123',
}

beforeEach(() => {
  for (const [name, value] of Object.entries(ENV)) vi.stubEnv(name, value)
  rows = 0
})
afterEach(() => vi.unstubAllEnvs())

async function ask(code: string, cookie?: string) {
  const headers: Record<string, string> = { 'content-type': 'application/json' }
  if (cookie) headers.cookie = cookie
  return register(new NextRequest('http://localhost:3771/api/card/passkey/register', { method: 'POST', headers, body: JSON.stringify({ step: 'options', code }) }))
}

const session = async () => `${SESSION_COOKIE}=${(await mintSession({ env: ENV }))!.value}`

describe('adding a passkey', () => {
  it('with no passkey yet, the right code alone is enough', async () => {
    const response = await ask(ENV.CARD_ENROLL_CODE)
    expect(response.status).toBe(200)
    expect((await response.json()).challenge).toEqual(expect.any(String))
  })

  it('refuses a wrong code, with or without a session', async () => {
    for (const cookie of [undefined, await session()]) {
      const response = await ask('not-the-code', cookie)
      expect(response.status).toBe(403)
      expect(await response.json()).toEqual({ error: 'That code is not right.' })
    }
  })

  it('once a passkey exists, refuses the right code without a session, just as a wrong code', async () => {
    rows = 1
    for (const cookie of [undefined, `${SESSION_COOKIE}=AQ.AAAAAAAAAAAAAAAAAAAAAA`]) {
      const response = await ask(ENV.CARD_ENROLL_CODE, cookie)
      expect(response.status).toBe(403)
      expect(await response.json()).toEqual({ error: 'That code is not right.' })
    }
  })

  it('once a passkey exists, adds another with the right code and a valid session', async () => {
    rows = 1
    const response = await ask(ENV.CARD_ENROLL_CODE, await session())
    expect(response.status).toBe(200)
  })
})
