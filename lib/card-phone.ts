import 'server-only'
import { CARD, type CardConfig } from '@/lib/card'
import type { CardKind } from '@/lib/card-token'

/**
 * The card's phone numbers (owner, 2026-12-13: "either my personal or my
 * Telnyx number ... pick which one depending on who I talk to", and "I don't
 * want to expose the Telnyx number either"). Neither is in the repo or the
 * build: both reach the Worker at runtime as secrets, and a page shows one only
 * to a request whose card token is of that kind (lib/card-token.ts).
 *
 * - `business`: CARD_PHONE_BUSINESS, the n8builds (Telnyx) number.
 * - `personal`: CARD_PHONE_PERSONAL, his own cell.
 * (The secret names come from the brand's config, lib/card.ts.)
 * - `printed`: no number (the printed card's code cannot be taken back).
 *
 * Never log either value.
 */

type Env = Record<string, string | undefined>

/** A number in E.164 form (+15551234567), from a value that may carry spaces, dashes, dots or brackets; else undefined. */
export function e164(value: string | undefined): string | undefined {
  const compact = value?.replace(/[\s().-]/g, '')
  return compact && /^\+[1-9]\d{6,14}$/.test(compact) ? compact : undefined
}

/**
 * The number a card of this kind shows, from the secret its brand names
 * (CardBrand.phoneSecrets), or undefined: none for the printed kind, or while
 * the secret is unset.
 */
export function phoneFor(kind: CardKind, env: Env = process.env, card: CardConfig = CARD): string | undefined {
  if (kind === 'printed') return undefined
  return e164(env[card.brand.phoneSecrets[kind]])
}
