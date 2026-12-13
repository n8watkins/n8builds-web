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
