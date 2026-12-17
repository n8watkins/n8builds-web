import 'server-only'
import { relyingParty } from '@/lib/card-passkeys'
import { mintCardToken, type CardKind } from '@/lib/card-token'
import { qrSvg, type QrSvg } from '@/lib/qr'

/** The hole for the n8 mark in a link code, in modules (odd, so it centers on the middle module). */
const LINK_HOLE = 9

export interface CardLink {
  kind: CardKind
  url: string
  qr: QrSvg
  /** Seconds since the epoch. */
  expires: number
}

/**
 * A fresh link to the card of this kind (`/card?k=<token>`, good for
 * CARD_TOKEN_TTL_SECONDS) and its QR code, as the card app shows it. On the
 * site's own address on a deployed Worker, the request's elsewhere (tests).
 * Null while CARD_TOKEN_KEY is unset.
 */
export async function cardLink(kind: CardKind, requestUrl: string): Promise<CardLink | null> {
  const minted = await mintCardToken(kind)
  if (!minted) return null
  const url = `${relyingParty(requestUrl).origin}/card?k=${minted.token}`
  // High error correction: the link is short, so the code stays coarse and quick to scan,
  // and can spare a 9-module hole for the n8 mark.
  return { kind, url, qr: qrSvg(url, { ecc: 'Q', hole: LINK_HOLE }), expires: minted.expires }
}

/** The Tech for Pros card: a fixed page that takes no query parameters, so its code never changes (owner, 2026-12-16). */
export const TECH_FOR_PROS_URL = 'https://techforpros.com/card'

export interface FixedCardLink {
  url: string
  qr: QrSvg
}

/**
 * The code to the Tech for Pros card, made like the others (same hole for the
 * n8 mark) but at level H: the short link would fit version 3 at Q, whose
 * 29 modules the 9-module hole would cover too much of; H makes it version 4,
 * the same size as the card links, with the hole at 7% of the code (H recovers 30%).
 */
export function techForProsLink(): FixedCardLink {
  return { url: TECH_FOR_PROS_URL, qr: qrSvg(TECH_FOR_PROS_URL, { ecc: 'H', hole: LINK_HOLE }) }
}
