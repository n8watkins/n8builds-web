import { EMAIL_CONFIG } from '@/lib/email/config'
import { sendEmail } from '@/lib/email/send'
import type { EmailResult } from '@/lib/email/sender'
import { C, FONT, MONO, brandBar, button, card, countryFor, pacificTime, pill, sanitizeHtml, shell } from '@/lib/email/templates'
import type { CardMessage } from '@/lib/validations/card'
import type { CardSource } from '@/lib/card'
import { logger } from '@/lib/logger'
import { alertCause, alertOwner } from '@/lib/sentry/alert'

/**
 * "Send me yours" from the networking card (/card): one email to the owner
 * with the visitor's name, their email address and phone number (at least one
 * of the two) and their note. Nothing is stored and the visitor gets no
 * auto-reply, so the form can't send mail to anyone else. When they left an
 * email address, replying goes straight to it.
 */

const SOURCE_LABEL: Record<CardSource, string> = {
  card: 'Your printed card',
  phone: 'Your phone, in person',
  link: 'A shared link',
  pdf: 'Your card PDF',
}

type Options = { receivedAt?: Date; country?: string }

export const cardMessageSubject = (message: Pick<CardMessage, 'name'>) => `📇 From your card: ${message.name}`

/** A tel: link for a phone number as typed: its digits, and a leading + if there was one. */
const telHref = (phone: string) => `tel:${phone.trim().startsWith('+') ? '+' : ''}${phone.replace(/\D/g, '')}`

const link = (href: string, text: string) => `<a href="${href}" style="color:${C.cyan};text-decoration:none;">${sanitizeHtml(text)}</a>`

export function createCardMessageHtml(message: CardMessage, { receivedAt = new Date(), country }: Options = {}): string {
  const name = sanitizeHtml(message.name)
  const place = countryFor(country)
  const { email, phone } = message
  const row = (label: string, value: string) => `
                <tr>
                  <td class="meta-label" valign="top" style="width:96px;padding:0 12px 10px 0;font-family:${MONO};font-size:11px;letter-spacing:1px;text-transform:uppercase;color:${C.faint};">${label}</td>
                  <td valign="top" style="padding:0 0 10px;font-family:${FONT};font-size:15px;color:${C.text};">${value}</td>
                </tr>`
  const action = email ? button(`mailto:${sanitizeHtml(email)}`, `Email ${name} &rarr;`) : button(telHref(phone), `Call ${name} &rarr;`)
  const inner = `
                <tr>
                  <td class="px" style="padding:30px 36px 8px;">
                    ${pill('📇&nbsp; From your card')}
                    <h1 class="h1" style="margin:16px 0 6px;font-family:${FONT};font-size:28px;line-height:34px;font-weight:800;color:${C.white};letter-spacing:-0.5px;">${name} sent you their details</h1>
                    <p style="margin:0;font-family:${FONT};font-size:14px;color:${C.muted};">${pacificTime(receivedAt)}</p>
                  </td>
                </tr>
                <tr>
                  <td class="px" style="padding:22px 36px 6px;">
                    <table role="presentation" class="stack" width="100%" cellspacing="0" cellpadding="0" border="0">
                      ${row('Name', name)}
                      ${email ? row('Email', link(`mailto:${sanitizeHtml(email)}`, email)) : ''}
                      ${phone ? row('Phone', link(telHref(phone), phone)) : ''}
                      ${message.source ? row('Opened from', SOURCE_LABEL[message.source]) : ''}
                      ${place ? row('Country', `${place.flag} ${sanitizeHtml(place.name)}`) : ''}
                    </table>
                  </td>
                </tr>
                ${
                  message.note
                    ? `<tr>
                  <td class="px" style="padding:6px 36px 6px;">
                    <div style="padding:16px 18px;border-radius:12px;background:${C.panel};border:1px solid ${C.line};font-family:${FONT};font-size:15px;line-height:24px;color:${C.text};white-space:pre-wrap;">${sanitizeHtml(message.note)}</div>
                  </td>
                </tr>`
                    : ''
                }
                <tr>
                  <td class="px" style="padding:20px 36px 32px;">
              ${action}
                    ${email ? `<p style="margin:14px 0 0;font-family:${FONT};font-size:13px;line-height:20px;color:${C.muted};">Or just hit reply: it goes straight to ${sanitizeHtml(email)}.</p>` : ''}
                  </td>
                </tr>`
  const body = `${brandBar('Card')}
${card(inner)}
          <tr>
            <td align="center" style="padding:18px 8px 0;font-family:${FONT};font-size:12px;line-height:19px;color:${C.faint};">
              No auto-reply was sent, and nothing was stored.<br>
              From &ldquo;Send me yours&rdquo; on <a href="${EMAIL_CONFIG.siteUrl}/card" style="color:${C.muted};text-decoration:underline;">${EMAIL_CONFIG.siteDomain}/card</a>
            </td>
          </tr>`
  return shell({ title: `${name} sent you their details`, preheader: `📇 ${name} sent their details from your card`, body })
}

export function createCardMessageText(message: CardMessage, { receivedAt = new Date(), country }: Options = {}): string {
  const place = countryFor(country)
  const { email, phone } = message
  return [
    `📇 From your card: ${message.name} sent you their details`,
    '',
    `Name:        ${message.name}`,
    ...(email ? [`Email:       ${email}`] : []),
    ...(phone ? [`Phone:       ${phone}`] : []),
    ...(message.source ? [`Opened from: ${SOURCE_LABEL[message.source]}`] : []),
    ...(place ? [`Country:     ${place.name}`] : []),
    `When:        ${pacificTime(receivedAt)}`,
    ...(message.note ? ['', message.note] : []),
    '',
    ...(email ? [`Reply to this email to answer: it goes straight to ${email}.`] : []),
    'No auto-reply was sent, and nothing was stored.',
    `From "Send me yours" on ${EMAIL_CONFIG.siteDomain}/card`,
  ].join('\n')
}

/** Sends the owner the visitor's details; their email address, when they gave one, is the reply-to. */
export async function sendCardMessage(message: CardMessage, { country }: { country?: string } = {}): Promise<EmailResult> {
  try {
    const receivedAt = new Date()
    const notificationId = await sendEmail({
      // mailroom's kinds for this app are fixed; this is a notice to the owner, like the contact form's.
      kind: 'contact-notice',
      to: EMAIL_CONFIG.to,
      replyTo: message.email || EMAIL_CONFIG.contactEmail,
      subject: cardMessageSubject(message),
      html: createCardMessageHtml(message, { receivedAt, country }),
      text: createCardMessageText(message, { receivedAt, country }),
      images: ['logo'],
    })
    logger.info('✅ Card message sent:', notificationId)
    return { success: true, notificationId }
  } catch (error) {
    logger.error('❌ Card message email error:', error)
    alertOwner('A message from your card did not reach you', { cause: alertCause(error) })
    return { success: false, error: 'Failed to send. Please try again later.' }
  }
}
