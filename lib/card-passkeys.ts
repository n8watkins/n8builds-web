import 'server-only'
import type { WebAuthnCredential } from '@simplewebauthn/server'
import { CARD } from '@/lib/card'
import { base64Url, fromBase64Url } from '@/lib/card-token'
import type { D1Database } from '@/lib/db'

/**
 * The passkeys that unlock the card app (/card/show), in the waitlist
 * database's `card_passkeys` table (migrations/waitlist/0006_card_passkeys.sql).
 */

interface Row {
  id: string
  public_key: string
  counter: number
  transports: string | null
}

function toCredential(row: Row): WebAuthnCredential | null {
  const publicKey = fromBase64Url(row.public_key)
  if (!publicKey) return null
  let transports: WebAuthnCredential['transports']
  try {
    transports = row.transports ? JSON.parse(row.transports) : undefined
  } catch {
    transports = undefined
  }
  return { id: row.id, publicKey, counter: row.counter, transports }
}

export class CardPasskeys {
  constructor(private readonly db: D1Database) {}

  async list(): Promise<WebAuthnCredential[]> {
    const { results } = await this.db.prepare('SELECT id, public_key, counter, transports FROM card_passkeys ORDER BY created_at').all<Row>()
    return results.map(toCredential).filter((c): c is WebAuthnCredential => c !== null)
  }

  /** Every row, readable or not: what decides whether the code alone may still add the first passkey. */
  async count(): Promise<number> {
    const row = await this.db.prepare('SELECT COUNT(*) AS n FROM card_passkeys').first<{ n: number }>()
    return row?.n ?? 0
  }

  async get(id: string): Promise<WebAuthnCredential | null> {
    const row = await this.db.prepare('SELECT id, public_key, counter, transports FROM card_passkeys WHERE id = ?').bind(id).first<Row>()
    return row ? toCredential(row) : null
  }

  async add(credential: WebAuthnCredential, now = new Date()): Promise<void> {
    await this.db
      .prepare('INSERT INTO card_passkeys (id, public_key, counter, transports, created_at) VALUES (?, ?, ?, ?, ?)')
      .bind(credential.id, base64Url(credential.publicKey), credential.counter, credential.transports ? JSON.stringify(credential.transports) : null, now.toISOString())
      .run()
  }

  async used(id: string, counter: number, now = new Date()): Promise<void> {
    await this.db.prepare('UPDATE card_passkeys SET counter = ?, last_used_at = ? WHERE id = ?').bind(counter, now.toISOString(), id).run()
  }
}

/**
 * Who the passkeys belong to, as WebAuthn sees it. On a deployed Worker the
 * site's own address, whatever Host the request claims; elsewhere (`next
 * start` in the tests) the address the request came to, so a test browser on
 * localhost can enroll.
 */
export function relyingParty(requestUrl: string, env: Record<string, string | undefined> = process.env): { rpID: string; origin: string } {
  const origin = env.APP_ENV ? new URL(CARD.site).origin : new URL(requestUrl).origin
  return { rpID: new URL(origin).hostname, origin }
}
