'use client'
import { useState } from 'react'
import { FiCheck, FiShare } from 'react-icons/fi'
import { CARD, cardSummary, fullName } from '@/lib/card'
import { copyText } from '@/lib/copy-text'

/**
 * Share the card: the phone's share sheet where there is one (Web Share API),
 * otherwise the link is copied. It shares the link of this visit, token
 * included, so the card opens for the person it is passed to until it expires.
 */
export default function CardShareButton() {
  const [copied, setCopied] = useState(false)

  const share = async () => {
    // The link this visit came in on: the card only opens with its token (or the printed card's own link).
    const url = window.location.href
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: fullName(CARD), text: `${fullName(CARD)}: ${cardSummary(CARD)}`, url })
        return
      } catch (error) {
        // Closing the sheet is a choice, not a failure; anything else falls back to copying.
        if (error instanceof DOMException && error.name === 'AbortError') return
      }
    }
    if (await copyText(url)) {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  return (
    <button
      type="button"
      onClick={share}
      className="-mr-1 inline-flex min-h-11 items-center gap-2 rounded-full px-3.5 text-sm font-semibold text-slate-200 transition-colors hover:bg-white/6 hover:text-white focus-visible:outline-2 focus-visible:outline-cyan-300"
    >
      {copied ? <FiCheck className="size-4 text-cyan-300" aria-hidden="true" /> : <FiShare className="size-4" aria-hidden="true" />}
      <span aria-live="polite">{copied ? 'Link copied' : 'Share'}</span>
    </button>
  )
}
