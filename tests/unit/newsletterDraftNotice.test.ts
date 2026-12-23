import { describe, expect, it, vi } from 'vitest'
import { EMAIL_CONFIG } from '@/lib/email/config'
import { KIT_BROADCASTS_URL, draftNoticeEmail, sendDraftNotice } from '@/lib/newsletter/draftNotice'

/** The owner's "ready to review" email, against a stand-in for mailroom's binding: nothing is sent. */

vi.mock('@/lib/logger', () => ({ logger: { info: vi.fn(), notice: vi.fn(), warn: vi.fn(), error: vi.fn() } }))

const draft = { title: 'Hello & <welcome>\nagain', slug: 'hello' }

describe('draftNoticeEmail', () => {
  it('names the post, links the post and Kit, and says nothing goes out on its own', () => {
    const email = draftNoticeEmail(draft)
    expect(email.subject).toBe('Newsletter draft ready to review: Hello & <welcome> again')
    for (const body of [email.html, email.text]) {
      expect(body).toContain(KIT_BROADCASTS_URL)
      expect(body).toContain('https://n8builds.dev/blog/hello')
      expect(body).toContain('Nothing goes out until you send it.')
    }
    expect(email.html).toContain('Hello &amp; &lt;welcome&gt; again')
    expect(email.html).not.toContain('<welcome>')
  })
})

describe('sendDraftNotice', () => {
  it("goes through mailroom to the site's own address", async () => {
    const send = vi.fn(async () => ({ ok: true as const, messageId: 'm1' }))
    await sendDraftNotice(draft, { send })
    expect(send).toHaveBeenCalledTimes(1)
    expect(send).toHaveBeenCalledWith(expect.objectContaining({ kind: 'contact-notice', to: EMAIL_CONFIG.to, subject: expect.stringContaining('ready to review') }))
  })

  it('throws when mailroom refuses it, or the binding is missing', async () => {
    await expect(sendDraftNotice(draft, { send: async () => ({ ok: false, code: 'cap_app_day', retryable: false, message: 'cap' }) })).rejects.toThrow('cap_app_day')
    await expect(sendDraftNotice(draft, undefined)).rejects.toThrow('MAILROOM')
  })
})
