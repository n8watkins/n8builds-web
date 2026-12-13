'use client'
import { FiArrowDown, FiMail } from 'react-icons/fi'
import { useNewsletterOn } from '@/hooks/useNewsletterOn'
import { cn } from '@/lib/utils'

/**
 * One line that invites a reader to the newsletter where the sign-up itself is
 * further down the page (owner, 2026-12-13: "I'm not really seeing any call to
 * actions to join the newsletter"): on /blog and early in a post, below the
 * widths that have a side column. It scrolls to the page's sign-up
 * (NewsletterSignup's `newsletter-<variant>` section) and puts the cursor in its
 * email field. Hidden while the newsletter switch is off, like the sign-up.
 */
export default function NewsletterCta({
  target,
  text = 'Get new notes by email',
  stacked = false,
  className,
}: {
  /** The id of the NewsletterSignup section to go to, e.g. `newsletter-post`. */
  target: string
  text?: string
  /** For a narrow column: the text over "Subscribe" instead of beside it. */
  stacked?: boolean
  className?: string
}) {
  const on = useNewsletterOn()
  if (!on) return null
  return (
    <a
      href={`#${target}`}
      data-newsletter-cta
      onClick={(e) => {
        const section = document.getElementById(target)
        if (!section) return
        e.preventDefault()
        const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
        section.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' })
        document.getElementById(`${target}-email`)?.focus({ preventScroll: true })
      }}
      className={cn(
        stacked ? 'group flex flex-wrap items-center gap-x-2.5 gap-y-1.5' : 'group flex min-h-12 items-center gap-3',
        'rounded-xl border border-cyan-400/25 bg-cyan-400/[0.06] px-4 py-2.5 text-sm font-semibold text-cyan-100 transition-colors hover:border-cyan-300/50 hover:bg-cyan-400/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400',
        className
      )}
    >
      <FiMail aria-hidden className="h-4 w-4 shrink-0 text-cyan-300" />
      <span className="flex-1">{text}</span>
      <span className={cn('inline-flex items-center gap-1 text-xs font-semibold text-cyan-300', stacked && 'basis-full pl-6.5')}>
        Subscribe
        <FiArrowDown aria-hidden className="h-3.5 w-3.5 transition-transform group-hover:translate-y-0.5" />
      </span>
    </a>
  )
}
