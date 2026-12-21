'use client'
import { useEffect, useId, useRef, useState } from 'react'
import { FiDownload, FiMail, FiMessageSquare, FiPhone, FiSend, FiUserPlus } from 'react-icons/fi'
import SendMeYours from '@/components/card/SendMeYours'
import { cardSource, type CardSource, type PrimaryAction } from '@/lib/card'
import { trackEvent } from '@/lib/analytics'
import { cn } from '@/lib/utils'

// Solid backgrounds, not see-through ones: the backdrop's lights pass behind the buttons, never through them (owner, 2026-12-08).
const solid =
  'flex h-(--save) w-full flex-col items-center justify-center gap-0.5 rounded-2xl bg-cyan-300 text-[1.05rem] font-bold leading-tight text-slate-950 shadow-[0_10px_30px_-12px_rgb(var(--wire-rgb)/0.7)] transition-[filter] hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300'
const quiet =
  'flex h-(--quiet) w-full items-center justify-center gap-2 whitespace-nowrap rounded-2xl border border-white/12 bg-[#11182a] text-[0.95rem] font-semibold text-slate-100 max-[340px]:gap-1.5 max-[340px]:text-[0.8125rem] transition-colors hover:border-white/20 hover:bg-[#19213a] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300'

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
  const pair = useRef<HTMLDivElement>(null)

  useEffect(() => {
    // A link from his card app (?k=) counts as his phone; the printed card and the PDF say so in ?src=.
    const params = new URLSearchParams(window.location.search)
    const src = params.has('k') ? 'phone' : cardSource(params.get('src'))
    setSource(src)
    trackEvent('card_view', { event_category: 'Card', source: src ?? 'direct' })
  }, [])

  const toggle = () => {
    setOpen((was) => !was)
    if (!open) {
      requestAnimationFrame(() => {
        // The row with this button goes to the top of the screen, so the form's
        // heading and first fields show above the phone's keyboard (owner, 2026-12-08).
        const row = pair.current
        if (row) window.scrollTo({ top: row.getBoundingClientRect().top + window.scrollY - 12, behavior: 'smooth' })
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
            {/* Two levels: what it does, with the contact icon, and under it how, with a small download icon. */}
            <span className="flex items-center gap-2.5">
              <FiUserPlus className="size-5 shrink-0" aria-hidden="true" strokeWidth={2.4} />
              Save my contact
            </span>
            <span className="flex items-center gap-1.5 text-[0.75rem] font-semibold text-slate-950/70">
              <FiDownload className="size-3.5 shrink-0" aria-hidden="true" strokeWidth={2.6} />
              Download .vcf file
            </span>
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
            className={cn(quiet, open && 'border-cyan-300/50 bg-[#0b2733] hover:bg-[#0b2733] text-cyan-100')}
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
    <div className="mt-(--gap)">
      <div className="flex flex-col gap-2.5">
        {button(first)}
        {/* The rest in pairs. */}
        <div ref={pair} className="grid grid-cols-2 gap-2.5">
          {rest.map(button)}
        </div>
      </div>
      <div id={formId} ref={panel} hidden={!open}>
        {open && <SendMeYours source={source} turnstileSiteKey={turnstileSiteKey} email={email} />}
      </div>
    </div>
  )
}
