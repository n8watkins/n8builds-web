import { z } from 'zod'

// Zod JIT-compiles object parsers with new Function() after probing whether
// eval is allowed. Our Content-Security-Policy forbids eval, so the probe would
// log a violation on every page that loads this schema. Jitless parsing is
// plenty fast for a four-field form.
z.config({ jitless: true })

/** A visitor's email address, as the contact form and the free site claim check it. */
export const emailSchema = z
  .email('Please enter a valid email address')
  .max(100, 'Email must be less than 100 characters')
  .refine((email) => {
    const parts = email.split('@')
    return parts.length === 2 && parts[1].includes('.')
  }, 'Please enter a valid email address')

// The form is name, email, an optional typed topic and message (2026-12-12: no
// topic chooser, no preset cards). An older cached page may still send the old
// chooser's `subject`; zod drops keys the schema doesn't name, so it is ignored
// (it is not mapped to `topic`: its values were preset ids, not words).
export const contactFormSchema = z.object({
  name: z
    .string()
    .min(2, 'Name must be at least 2 characters')
    .max(50, 'Name must be less than 50 characters')
    // Letters, spaces, and the punctuation real names use (O'Brien, Jean-Luc,
    // J. Smith). Plain spaces only: no newlines or tabs.
    .regex(/^[a-zA-ZÀ-ÿ\u0100-\u017F\u0180-\u024F\u1E00-\u1EFF '.-]+$/, 'Name contains invalid characters'),

  email: emailSchema,

  // What the visitor wants to talk about, in their own words. Required
  // (owner, 2026-12-13: "The topic should not be optional"), one line:
  // trimmed, capped, and no control characters (it goes into the owner's
  // email subject, so a newline must not get through).
  topic: z
    .string({ error: 'Please add a topic' })
    .trim()
    .min(1, 'Please add a topic, a few words on what your message is about')
    .max(120, 'Topic must be less than 120 characters')
    .regex(/^[^\u0000-\u001f\u007f]*$/, 'Topic must be a single line'),

  message: z
    .string()
    .min(10, 'Message must be at least 10 characters')
    .max(1000, 'Message must be less than 1000 characters'),

  turnstile: z
    .string()
    .min(1, 'Please complete the Turnstile verification'),

  // Security: Honeypot field
  honeypot: z.string().max(0, 'Bot detected'),
})

export type ContactFormData = z.infer<typeof contactFormSchema>

/**
 * A free site claim (a quote request until 2026-12-23, hence the names): just the visitor's
 * email, from the field on the homepage's Tech for Pros ad, posted to /api/contact
 * with `kind` set, through the same Turnstile, honeypot and rate limits.
 */
export const QUOTE_KIND = 'techforpros-quote'
export const quoteRequestSchema = z.object({
  kind: z.literal(QUOTE_KIND),
  email: emailSchema,
  turnstile: z.string().min(1, 'Please complete the Turnstile verification'),
  honeypot: z.string().max(0, 'Bot detected'),
})

export type QuoteRequest = z.infer<typeof quoteRequestSchema>
