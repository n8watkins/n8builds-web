'use client'

import React, { useEffect, useRef } from 'react'
import dynamic from 'next/dynamic'
import FadeIn from '@/components/ui/FadeIn'
import { loadContactResolver, useContactFormSubmit } from './useContactFormSubmit'
import { ContactFormFields } from './ContactFormFields'

import { SendingFallback, SuccessFallback } from './ContactFormFallbacks'
import { trackContactEvent } from '@/lib/analytics'
import { CONTACT_PRESETS } from '@/lib/contactPresets'
import { useTurnstileOnIntent } from '@/hooks/useTurnstileOnIntent'
import type { ContactPreset } from './ContactPanel'

// The form is in no page's first JavaScript: it comes with the contact panel
// (ContactPanelLoader). The sending and success screens (and their motion
// animations) and the validation load once the panel first opens
// (preloadScreens), so they are ready well before a message is sent. Each
// holds the form's height while it loads, so the card doesn't collapse, and
// if its chunk is gone (a deploy since the page was opened) a plain version
// still tells the visitor their message went out.
const screenPlaceholder = () => <div className="min-h-[330px]" />
const loadSending = () => import('./ContactFormLoading')
const loadSuccess = () => import('./ContactFormSuccess')
const preloadScreens = () =>
  Promise.all([loadContactResolver(), loadSending(), loadSuccess(), import('@/lib/motion-features')]).catch(() => {})
const ContactFormLoading = dynamic(
  () => loadSending().then((mod) => mod.ContactFormLoading, () => SendingFallback),
  { ssr: false, loading: screenPlaceholder }
)
const ContactFormSuccess = dynamic(
  () => loadSuccess().then((mod) => mod.ContactFormSuccess, () => SuccessFallback),
  { ssr: false, loading: screenPlaceholder }
)

interface ContactFormProps {
  className?: string
  /** A message to start with, from a preset link (lib/contactPresets.ts). */
  preset?: ContactPreset | null
}

export default function ContactForm({ className, preset = null }: ContactFormProps) {
  // Under `next dev` the server skips Turnstile, and the production site key
  // rejects localhost (Cloudflare error 110200), so don't render the widget.
  const turnstileSiteKey =
    process.env.NODE_ENV === 'development' ? '' : process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || ''

  if (!turnstileSiteKey && process.env.NODE_ENV === 'production') {
    console.error('Missing NEXT_PUBLIC_TURNSTILE_SITE_KEY')
  }

  // Turnstile runs on the visitor's first focus or input in the form, not with the page.
  const turnstile = useTurnstileOnIntent(turnstileSiteKey, {
    onToken: () => trackContactEvent('turnstile_complete'),
  })

  const {
    submissionState,
    setSubmissionState,
    errorMessage,
    isVerifying,
    liveRegionMessage,
    showConfetti,
    setShowConfetti,
    confettiKey,
    setConfettiKey,
    form,
    handleFormSubmit,
  } = useContactFormSubmit(turnstile)

  // The form mounts when the panel first opens: count the view, and fetch the
  // validation and the sending and success screens.
  useEffect(() => {
    trackContactEvent('view')
    preloadScreens()
  }, [])

  // A preset link (lib/contactPresets.ts) starts the message, unless the
  // visitor has already typed one. Each request applies once.
  const applied = useRef(0)
  const { getValues, setValue } = form
  useEffect(() => {
    if (!preset || preset.n === applied.current) return
    applied.current = preset.n
    if (!getValues('message')?.trim()) setValue('message', CONTACT_PRESETS[preset.id].message, { shouldDirty: true })
  }, [preset, getValues, setValue])

  // Auto-reset state after timeout (30 seconds)
  useEffect(() => {
    if (submissionState === 'success' || submissionState === 'error') {
      const timeoutId = setTimeout(() => {
        setSubmissionState('idle')
        // Note: liveRegionMessage is managed by the hook and will be cleared on next submission
      }, 30000)

      return () => clearTimeout(timeoutId)
    }
  }, [submissionState, setSubmissionState])

  if (submissionState === 'submitting') {
    return <ContactFormLoading />
  }

  if (submissionState === 'success') {
    return (
      <ContactFormSuccess
        showConfetti={showConfetti}
        confettiKey={confettiKey}
        onSendAnother={() => {
          setSubmissionState('idle')
          setShowConfetti(false)
        }}
      />
    )
  }

  return (
    <FadeIn className={className}>
      {/* Accessibility: Live region for screen readers */}
      <div
        aria-live="polite"
        aria-atomic="true"
        className="sr-only"
      >
        {liveRegionMessage}
      </div>

      <ContactFormFields
        form={form}
        submissionState={submissionState}
        errorMessage={errorMessage}
        isVerifying={isVerifying}
        onSubmit={handleFormSubmit}
        turnstileWidget={turnstile.widget}
        turnstileIntent={turnstile.intentProps}
      />
    </FadeIn>
  )
}
