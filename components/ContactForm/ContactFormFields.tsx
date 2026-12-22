'use client'

import React from 'react'
import { UseFormReturn } from 'react-hook-form'
import FadeIn from '@/components/ui/FadeIn'
import { ContactInput } from '@/components/ui/ContactInput'
import { ContactTextarea } from '@/components/ui/ContactTextarea'
import type { ContactFormData } from '@/lib/validations/contact'
import { trackContactEvent } from '@/lib/analytics'
import { useHydrated } from '@/hooks/useHydrated'
import type { TurnstileOnIntent } from '@/hooks/useTurnstileOnIntent'
import { SubmissionState } from './useContactFormSubmit'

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
  const {
    register,
    watch,
    getValues,
    trigger,
    formState: { errors, isSubmitting },
  } = form

  const charCount = watch('message')?.length || 0
  const isBusy = isSubmitting || isVerifying
  // The server-rendered button has no click handler until hydration, so a
  // click before then would be silently lost.
  const hydrated = useHydrated()

  const handleFieldFocus = (fieldName: string) => {
    trackContactEvent('field_focus', fieldName)
  }

  // A mistyped address says so on leaving the field, not first after Send. An empty one stays
  // quiet: the visitor may still be on the way to it. On the way to a button, Send checks every
  // field itself, and a message appearing now would move the button from under the click.
  const checkEmail = (e: React.FocusEvent<HTMLInputElement>) => {
    if (e.relatedTarget instanceof HTMLButtonElement) return
    if (getValues('email').trim()) void trigger('email')
  }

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
      {/* Security: Honeypot field - hidden from users */}
      <div className="hidden">
        <input
          type="text"
          {...register('honeypot')}
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
        />
      </div>

      {/* The fields fade up in a stagger, in CSS (FadeIn), so the form
          needs no animation library. */}
      {/* Name and Email side by side when the panel is wide enough (a container query: the panel, not the screen). */}
      <FadeIn delay={0.1} className="grid grid-cols-2 gap-3">
        <FadeIn delay={0.2}>
          <ContactInput
            {...register('name')}
            id="name"
            label="Name"
            placeholder="Jane Smith"
            error={errors.name?.message}
            onFocus={() => handleFieldFocus('name')}
            autoComplete="name"
            aria-required="true"
            disabled={isSubmitting}
          />
        </FadeIn>

        <FadeIn delay={0.25}>
          <ContactInput
            {...register('email', { onBlur: checkEmail })}
            id="email"
            type="email"
            label="Email"
            placeholder="jane@acme.com"
            error={errors.email?.message}
            onFocus={() => handleFieldFocus('email')}
            autoComplete="email"
            aria-required="true"
            disabled={isSubmitting}
          />
        </FadeIn>
      </FadeIn>

      <FadeIn delay={0.35}>
        <ContactInput
          {...register('topic')}
          id="topic"
          label="Topic"
          // Required (owner, 2026-12-13). Checked by the schema, not the
          // browser's own bubble, so it shows the same inline error as the rest.
          aria-required="true"
          placeholder="A project, a question ..."
          maxLength={120}
          error={errors.topic?.message}
          onFocus={() => handleFieldFocus('topic')}
          autoComplete="off"
          disabled={isSubmitting}
        />
      </FadeIn>

      <FadeIn delay={0.4}>
        <ContactTextarea
          {...register('message')}
          id="message"
          aria-required="true"
          label="Message"
          placeholder="What are you building, and where can I help?"
          rows={4}
          // Shorter on a phone, so the sheet fits without scrolling; still resizable.
          className="max-sm:h-24 max-sm:min-h-0"
          maxChars={1000}
          charCount={charCount}
          error={errors.message?.message}
          onFocus={() => handleFieldFocus('message')}
          disabled={isSubmitting}
        />
      </FadeIn>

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
