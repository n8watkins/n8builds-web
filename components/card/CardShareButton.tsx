'use client'
import { useState } from 'react'
import { FiCheck, FiShare } from 'react-icons/fi'
import { CARD, cardSummary, cardUrl, fullName } from '@/lib/card'
import { copyText } from '@/lib/copy-text'

/**
 * Share the card: the phone's share sheet where there is one (Web Share API),
 * otherwise the link is copied. The shared link is tagged ?src=link, whatever
 * the source of this visit.
 */
export default function CardShareButton() {
  const [copied, setCopied] = useState(false)

  const share = async () => {
    const url = cardUrl('link')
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
      className="-mr-1 inline-flex min-h-11 items-center gap-2 rounded-full px-3.5 text-sm font-semibold text-slate-200 transition-colors hover:bg-white/6 hover:text-white focus-visible:outline-2 focus-visible:outline-cyan-400"
    >
      {copied ? <FiCheck className="size-4 text-cyan-300" aria-hidden="true" /> : <FiShare className="size-4" aria-hidden="true" />}
      <span aria-live="polite">{copied ? 'Link copied' : 'Share'}</span>
    </button>
  )
}
