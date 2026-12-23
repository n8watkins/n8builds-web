import { EMAIL_CONFIG } from '@/lib/email/config'
import { sendEmail, type MailroomBinding } from '@/lib/email/send'
import { C, FONT, brandBar, button, card, paragraph, sanitizeHtml, shell } from '@/lib/email/templates'
import { postUrl } from '@/lib/newsletter/posts'

/**
 * The owner's "ready to review" email for a newsletter draft (docs/DECISIONS.md
 * "A new post is drafted, the owner sends it"). It goes to the site's own
 * address, which forwards to him, as the contact notices do, and counts as one
 * of mailroom's 'contact-notice' sends.
 */

/** Kit's Broadcasts page, where drafts are listed (help.kit.com "The Kit Broadcasts dashboard"). No per-draft address is documented. */
export const KIT_BROADCASTS_URL = 'https://app.kit.com/campaigns'

export function draftNoticeEmail({ title, slug }: { title: string; slug: string }) {
  // A subject is one line.
  const name = title.replace(/\s+/g, ' ').trim()
  const subject = `Newsletter draft ready to review: ${name}`
  const post = postUrl(slug)
  const nothing = 'Nothing goes out until you send it. Open the draft in Kit, then send or delete it.'
  const body = `${brandBar('Newsletter')}
${card(`                <tr>
                  <td class="px" style="padding:30px 36px 32px;">
                    <h1 class="h1" style="margin:0;font-family:${FONT};font-size:28px;line-height:34px;font-weight:800;color:${C.white};letter-spacing:-0.5px;">Ready to review</h1>
                    ${paragraph(`<a href="${sanitizeHtml(post)}" style="color:${C.cyan};">${sanitizeHtml(name)}</a>`, 14)}
                    ${paragraph(nothing, 14)}
                    <div style="margin-top:24px;">${button(KIT_BROADCASTS_URL, 'Open drafts in Kit')}</div>
                  </td>
                </tr>`)}`
  return {
    subject,
    html: shell({ title: sanitizeHtml(subject), preheader: nothing, body }),
    text: ['Ready to review', '', name, post, '', nothing, KIT_BROADCASTS_URL].join('\n'),
  }
}

/** Sends the notice through the cron's MAILROOM binding; throws when it can't. */
export async function sendDraftNotice(draft: { title: string; slug: string }, mailroom: MailroomBinding | undefined): Promise<void> {
  await sendEmail(
    { kind: 'contact-notice', to: EMAIL_CONFIG.to, replyTo: EMAIL_CONFIG.contactEmail, images: ['logo'], ...draftNoticeEmail(draft) },
    mailroom
  )
}
