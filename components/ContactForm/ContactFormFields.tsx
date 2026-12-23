'use client'

import React from 'react'
import { UseFormReturn } from 'react-hook-form'
import FadeIn from '@/components/ui/FadeIn'
import type { ContactFormData } from '@/lib/validations/contact'
import { trackContactEvent } from '@/lib/analytics'
import { useHydrated } from '@/hooks/useHydrated'
import type { TurnstileOnIntent } from '@/hooks/useTurnstileOnIntent'
import { ContactInputs } from './ContactInputs'
import { SubmissionState } from './useContactFormSubmit'

const trackFieldFocus = (field: string) => trackContactEvent('field_focus', field)

interface ContactFormFieldsProps {
  form: UseFormReturn<ContactFormData>
  submissionState: SubmissionState
  errorMessage: string
  isVerifying: boolean
  onSubmit: () => Promise<void>
  /** The invisible Turnstile widget (useTurnstileOnIntent), mounted on the first intent. */
  turnstileWidget: React.ReactNode
  turnstileIntent: TurnstileOnIntent['intentProps']
}

export function ContactFormFields({
  form,
  submissionState,
  errorMessage,
  isVerifying,
  onSubmit,
  turnstileWidget,
  turnstileIntent,
}: ContactFormFieldsProps) {
  const { isSubmitting } = form.formState
  const isBusy = isSubmitting || isVerifying
  // The server-rendered button has no click handler until hydration, so a
  // click before then would be silently lost.
  const hydrated = useHydrated()

  return (
    <form
      // The first focus or input in a field runs Turnstile (useTurnstileOnIntent).
      {...turnstileIntent}
      // Send is a real submit button, so Enter (or Go on a phone keyboard)
      // submits too. Before hydration the button is disabled and React isn't
      // listening yet, so nothing can be lost.
      onSubmit={(e) => {
        e.preventDefault()
        if (hydrated && !isBusy) onSubmit()
      }}
      id="contact-form"
      className="space-y-3 sm:min-h-[330px] sm:space-y-4"
    >
      <ContactInputs form={form} disabled={isSubmitting} onFieldFocus={trackFieldFocus} />

      {submissionState === 'error' && (
        <div
          className="fade-in bg-red-900/20 border border-red-800 rounded-lg p-4"
        >
          <p className="text-sm leading-relaxed text-red-200 flex items-start gap-3">
            <span aria-hidden="true" className="text-base leading-snug">😅</span>
            <span>{errorMessage}</span>
          </p>
        </div>
      )}

      <FadeIn delay={0.45} className="flex flex-col items-center gap-2 pt-1 sm:gap-3">
        {/* Invisible Cloudflare Turnstile: mounted and run on the first focus or
            input in the form; a Send before its token is ready waits for it. */}
        {turnstileWidget}

        <button
          type="submit"
          disabled={!hydrated || isBusy}
          className={`relative inline-flex h-12 w-full shrink-0 overflow-hidden rounded-lg p-px focus:outline-hidden focus-visible:ring-2 focus-visible:ring-cyan-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950 transition-all duration-200 ${
            isBusy ? "opacity-75 cursor-not-allowed" : ""
          }`}
        >
          <span className="absolute inset-[-1000%] animate-[spin_2s_linear_infinite] bg-[conic-gradient(from_90deg_at_50%_50%,#A5F3FC_0%,#2563EB_50%,#A5F3FC_100%)]" />
          <span className="inline-flex h-full w-full items-center justify-center whitespace-nowrap rounded-lg bg-slate-950 px-7 text-sm font-medium text-white backdrop-blur-3xl gap-2 pointer-events-none">
            {isVerifying ? "Verifying... 🛡️" : isSubmitting ? "Sending... 🚀" : "Send Message 🚀"}
          </span>
        </button>
        <p className="text-center text-sm text-balance text-slate-400">
          Or email me at{' '}
          <a
            href="mailto:contact@n8builds.dev"
            className="text-cyan-400 hover:text-cyan-300 underline underline-offset-2 max-sm:inline-flex max-sm:min-h-11 max-sm:items-center"
          >
            contact@n8builds.dev
          </a>
        </p>
      </FadeIn>

    </form>
  )
}
