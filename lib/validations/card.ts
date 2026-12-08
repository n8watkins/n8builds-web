import { z } from 'zod'
import { contactFormSchema, emailSchema } from '@/lib/validations/contact'
import { CARD_SOURCES } from '@/lib/card'

// Same reason as lib/validations/contact.ts: the CSP forbids eval.
z.config({ jitless: true })

/** A phone number as people type it: digits with spaces, dots, dashes, parentheses and a leading +; 7 to 15 digits. */
const PHONE = /^\+?[\d\s().-]{7,25}$/
export const isPhone = (value: string) => PHONE.test(value) && (value.match(/\d/g)?.length ?? 0) >= 7 && (value.match(/\d/g)?.length ?? 0) <= 15

export const isEmail = (value: string) => emailSchema.safeParse(value).success

/**
 * "Send me yours" on /card: the visitor's name, an email address, a phone
 * number or both (at least one), an optional note, and where the card was
 * opened from. Posted to /api/card behind the contact form's Turnstile,
 * honeypot and rate limits; it only emails the owner and stores nothing.
 */
export const cardMessageSchema = z
  .object({
    // The contact form's name rule, unchanged.
    name: contactFormSchema.shape.name,
    // Each is empty or valid; the check below wants at least one of them.
    email: z
      .string()
      .trim()
      .max(100, 'Keep it under 100 characters')
      .refine((value) => value === '' || isEmail(value), 'Enter a valid email address')
      .optional()
      .default(''),
    phone: z
      .string()
      .trim()
      .max(30, 'Keep it under 30 characters')
      .refine((value) => value === '' || isPhone(value), 'Enter a valid phone number')
      .optional()
      .default(''),
    note: z.string().trim().max(500, 'Keep the note under 500 characters').optional().default(''),
    source: z.enum(CARD_SOURCES).optional(),
    turnstile: z.string().min(1, 'Please complete the Turnstile verification'),
    honeypot: z.string().max(0, 'Bot detected'),
  })
  .refine((message) => message.email !== '' || message.phone !== '', {
    message: 'Enter an email address or a phone number',
    path: ['email'],
  })

export type CardMessage = z.infer<typeof cardMessageSchema>
