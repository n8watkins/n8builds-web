'use client'

import React from 'react'
import type { UseFormReturn } from 'react-hook-form'
import FadeIn from '@/components/ui/FadeIn'
import { ContactInput } from '@/components/ui/ContactInput'
import { ContactTextarea } from '@/components/ui/ContactTextarea'
import type { ContactFormData } from '@/lib/validations/contact'

/** The contact form's fields: what is asked, and how a field says it is wrong. Its button and what follows a send are its form's own. */
export function ContactInputs({
  form,
  disabled = false,
  onFieldFocus,
}: {
  form: UseFormReturn<ContactFormData>
  disabled?: boolean
  onFieldFocus?: (field: string) => void
}) {
  const {
    register,
    watch,
    getValues,
    trigger,
    formState: { errors },
  } = form
  const charCount = watch('message')?.length || 0

  // A mistyped address says so on leaving the field, not first after Send. An empty one stays
  // quiet: the visitor may still be on the way to it. On the way to a button, Send checks every
  // field itself, and a message appearing now would move the button from under the click.
  const checkEmail = (e: React.FocusEvent<HTMLInputElement>) => {
    if (e.relatedTarget instanceof HTMLButtonElement) return
    if (getValues('email').trim()) void trigger('email')
  }

  return (
    <>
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
            onFocus={() => onFieldFocus?.('name')}
            autoComplete="name"
            aria-required="true"
            disabled={disabled}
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
            onFocus={() => onFieldFocus?.('email')}
            autoComplete="email"
            aria-required="true"
            disabled={disabled}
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
          onFocus={() => onFieldFocus?.('topic')}
          autoComplete="off"
          disabled={disabled}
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
          // Shorter on a phone and in a short window, so the panel fits without scrolling; still resizable.
          className="h-24 min-h-0 roomy:h-auto roomy:min-h-28"
          maxChars={1000}
          charCount={charCount}
          error={errors.message?.message}
          onFocus={() => onFieldFocus?.('message')}
          disabled={disabled}
        />
      </FadeIn>
    </>
  )
}
