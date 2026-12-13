import 'server-only'
import { ACCESS_JWT_HEADER, accessConfig, verifyAccessJwt, type AccessConfig } from '@/lib/cloudflare-access'

/**
 * The card's phone numbers (owner, 2026-12-13: "I want to have my number
 * there, either my personal or my Telnyx number. And I want to be able to
 * pick which one depending on who I talk to"). Neither is in the repo or the
 * build: both reach the Worker at runtime as secrets.
 *
 * - `CARD_PHONE_BUSINESS`, the n8builds (Telnyx) number, is public: /card's
 *   Call, Text and Save contact, and the contact code on /card/show.
 * - `CARD_PHONE_PERSONAL`, his own cell, is only ever served to him: on
 *   /card/show and /card/show/personal.vcf, behind Cloudflare Access, and only
 *   once this Worker has checked the Access token itself (lib/cloudflare-access.ts).
 *
 * Never log either value.
 */

type Env = Record<string, string | undefined>

/** A number in E.164 form (+15551234567), from a value that may carry spaces, dashes, dots or brackets; else undefined. */
export function e164(value: string | undefined): string | undefined {
  const compact = value?.replace(/[\s().-]/g, '')
  return compact && /^\+[1-9]\d{6,14}$/.test(compact) ? compact : undefined
}

/** The public n8builds number, or undefined while the secret is unset (no phone on the card, as before). */
export function businessPhone(env: Env = process.env): string | undefined {
  return e164(env.CARD_PHONE_BUSINESS)
}

export interface PersonalDeps {
  env?: Env
  verify?: (token: string | null, config: AccessConfig) => Promise<boolean>
}

/**
 * The personal number, only for a request that carries a valid Access token
 * for the card's Access application; null otherwise, and always null while
 * the Access settings (`CF_ACCESS_TEAM_DOMAIN`, `CF_ACCESS_AUD`) or the
 * secret are unset, so the Personal option does not exist until then.
 */
export async function personalPhone(headers: Headers, { env = process.env, verify = verifyAccessJwt }: PersonalDeps = {}): Promise<string | null> {
  const config = accessConfig(env)
  const phone = e164(env.CARD_PHONE_PERSONAL)
  if (!config || !phone) return null
  return (await verify(headers.get(ACCESS_JWT_HEADER), config)) ? phone : null
}
