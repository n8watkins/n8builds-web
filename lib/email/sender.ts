import { EMAIL_CONFIG } from '@/lib/email/config'
import { sendEmail } from '@/lib/email/send'
import {
  autoReplySubject,
  contactEmailSubject,
  createAutoReplyHtml,
  createAutoReplyText,
  createContactEmailHtml,
  createContactEmailText,
  type ContactSource,
} from '@/lib/email/templates'
import type { ContactFormData } from '@/lib/validations/contact'
import { logger } from '@/lib/logger'
import { alertCause, alertOwner } from '@/lib/sentry/alert'

/**
 * Email sending result
 */
export interface EmailResult {
  success: boolean
  notificationId?: string
  autoReplyId?: string
  error?: string
}

/**
 * Send contact form notification and auto-reply emails
 * Handles both notification (to site owner) and auto-reply (to submitter).
 *
 * The notification is the message: once it is sent, the visitor's message has
 * arrived and this succeeds, whether or not the auto-reply goes out. A failed
 * auto-reply is reported to the owner, not to the visitor, who would
 * otherwise send the same message again.
 *
 * @param data - Validated contact form data
 * @param options.autoReply - false sends only the owner notification (the
 *   recipient has already had an auto-reply today)
 * @param options.country - the sender's ISO country code from Cloudflare's
 *   request geolocation, shown in the owner notification only (never the IP)
 * @param options.source - which site's form sent it, named in both emails
 * @returns EmailResult with success status and email IDs or error message
 *
 * @example
 * ```ts
 * const result = await sendContactEmails(validatedData)
 * if (!result.success) {
 *   return NextResponse.json({ error: result.error }, { status: 500 })
 * }
 * ```
 */
export async function sendContactEmails(
  data: ContactFormData,
  { autoReply = true, country, source = 'site' }: { autoReply?: boolean; country?: string; source?: ContactSource } = {}
): Promise<EmailResult> {
  let notificationId: string
  try {
    const receivedAt = new Date()

    // ========================================
    // STEP 1: Send notification email to site owner
    // ========================================
    logger.info('📧 Sending notification email')
    logger.info('   From:', EMAIL_CONFIG.from)
    logger.info('   To:', EMAIL_CONFIG.to)

    // The emails' images ride along as inline CID attachments, so they render
    // without depending on the deployed site or on remote-image loading.
    notificationId = await sendEmail({
      kind: 'contact-notice',
      to: EMAIL_CONFIG.to,
      replyTo: data.email,
      subject: contactEmailSubject(data),
      html: createContactEmailHtml(data, { autoReply, receivedAt, country, source }),
      text: createContactEmailText(data, { autoReply, receivedAt, country, source }),
      images: ['logo'],
    })

    logger.info('✅ Notification email sent successfully')
  } catch (error) {
    logger.error('❌ Email sending error:', error)
    alertOwner('A contact form message did not reach you', { cause: alertCause(error) })
    return {
      success: false,
      error: 'Failed to send email. Please try again later.',
    }
  }

  if (!autoReply) return { success: true, notificationId }

  try {
    // ========================================
    // STEP 2: Send auto-reply email to submitter
    // ========================================
    logger.info('📧 Sending auto-reply email')
    logger.info('   From:', EMAIL_CONFIG.from)
    logger.info('   To:', data.email)

    const autoReplyId = await sendEmail({
      kind: 'contact-reply',
      to: data.email,
      replyTo: EMAIL_CONFIG.contactEmail,
      subject: autoReplySubject(data),
      html: createAutoReplyHtml(data, source),
      text: createAutoReplyText(data, source),
      images: ['logo', 'lab', 'portfolio', 'techforpros', 'github', 'linkedin', 'x'],
    })

    logger.info('✅ Auto-reply email sent successfully')

    return { success: true, notificationId, autoReplyId }
  } catch (error) {
    logger.error('❌ Auto-reply email error:', error)
    alertOwner("A contact form auto-reply was not sent (the visitor's message did reach you)", { cause: alertCause(error), level: 'warning' })
    return { success: true, notificationId }
  }
}
