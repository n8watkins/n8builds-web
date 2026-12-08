'use client'
import { useEffect, useId, useRef, useState } from 'react'
import { FiDownload, FiMail, FiMessageSquare, FiPhone, FiSend, FiUserPlus } from 'react-icons/fi'
import SendMeYours from '@/components/card/SendMeYours'
import { cardSource, type CardSource, type PrimaryAction } from '@/lib/card'
import { trackEvent } from '@/lib/analytics'
import { cn } from '@/lib/utils'

const solid =
  'flex h-14 w-full items-center justify-between gap-2.5 rounded-2xl bg-cyan-300 px-5 text-base font-bold max-[340px]:px-4 max-[340px]:text-[0.9375rem] text-slate-950 shadow-[0_10px_30px_-12px_rgba(34,211,238,0.7)] transition-[filter] hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300'
const quiet =
  'flex h-13 w-full items-center justify-center gap-2 whitespace-nowrap rounded-2xl border border-white/12 bg-white/6 text-[0.95rem] font-semibold text-slate-100 max-[340px]:gap-1.5 max-[340px]:text-[0.8125rem] transition-colors hover:border-white/20 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300'

/**
 * The card's primary actions, in the order lib/card.ts gives them: Save
 * contact first and widest, Call and Text when a phone number is set, then
 * Send me yours (which opens the form under the buttons) and Email.
 * Also counts the visit per source (?src=), in Google Analytics where the
 * visitor allows it.
 */
export default function CardActions({
  actions,
  email,
  phone,
  vcardPath,
  turnstileSiteKey,
}: {
  actions: PrimaryAction[]
  email: string
  phone?: string
  vcardPath: string
  turnstileSiteKey: string
}) {
  const [open, setOpen] = useState(false)
  const [source, setSource] = useState<CardSource | null>(null)
  const formId = useId()
  const panel = useRef<HTMLDivElement>(null)

  useEffect(() => {
    // Read after hydration, so the page itself stays static.
    const src = cardSource(new URLSearchParams(window.location.search).get('src'))
    setSource(src)
    trackEvent('card_view', { event_category: 'Card', source: src ?? 'direct' })
  }, [])

  const toggle = () => {
    setOpen((was) => !was)
    if (!open) {
      requestAnimationFrame(() => {
        panel.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
        // By id: the form's first input is the hidden honeypot, which cannot take focus.
        panel.current?.querySelector<HTMLInputElement>('#card-name-field')?.focus({ preventScroll: true })
      })
    }
  }

  const button = (action: PrimaryAction) => {
    switch (action) {
      case 'save':
        return (
          <a key={action} href={vcardPath} className={solid} onClick={() => trackEvent('card_save', { event_category: 'Card', source: source ?? 'direct' })}>
            {/* The contact icon on the left, the download icon on the right: it saves a contact by downloading a .vcf file. */}
            <FiUserPlus className="size-5 shrink-0" aria-hidden="true" strokeWidth={2.4} />
            <span className="whitespace-nowrap">
              Save my contact <span className="font-semibold text-slate-950/70">(.vcf)</span>
            </span>
            <FiDownload className="size-5 shrink-0" aria-hidden="true" strokeWidth={2.4} />
            <span className="sr-only"> (downloads a contact file)</span>
          </a>
        )
      case 'call':
        return (
          <a key={action} href={`tel:${phone}`} className={quiet}>
            <FiPhone className="size-[1.1rem]" aria-hidden="true" />
            Call
          </a>
        )
      case 'text':
        return (
          <a key={action} href={`sms:${phone}`} className={quiet}>
            <FiMessageSquare className="size-[1.1rem]" aria-hidden="true" />
            Text
          </a>
        )
      case 'send':
        return (
          <button
            key={action}
            type="button"
            onClick={toggle}
            aria-expanded={open}
            aria-controls={formId}
            className={cn(quiet, open && 'border-cyan-300/50 bg-cyan-300/10 text-cyan-100')}
          >
            <FiSend className="size-[1.1rem]" aria-hidden="true" />
            Send me yours
          </button>
        )
      case 'email':
        return (
          <a key={action} href={`mailto:${email}`} className={quiet}>
            <FiMail className="size-[1.1rem]" aria-hidden="true" />
            Email
          </a>
        )
    }
  }

  const [first, ...rest] = actions
  return (
    <div className="mt-6 [@media(max-height:700px)]:mt-5">
      <div className="flex flex-col gap-2.5">
        {button(first)}
        {/* The rest in pairs. */}
        <div className="grid grid-cols-2 gap-2.5">{rest.map(button)}</div>
      </div>
      <div id={formId} ref={panel} hidden={!open} className="scroll-mt-4">
        {open && <SendMeYours source={source} turnstileSiteKey={turnstileSiteKey} email={email} />}
      </div>
    </div>
  )
}
