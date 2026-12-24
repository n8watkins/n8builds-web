import { beforeEach, describe, expect, it, vi } from 'vitest'
import { EmailRefusedError } from '@/lib/email/refused'

/**
 * What a visitor and the owner are told when an email fails: the owner's copy
 * is the message, so only its failure is the visitor's failure.
 */
const sendEmail = vi.fn()
const alertOwner = vi.fn()
vi.mock('@/lib/email/send', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/email/send')>()),
  sendEmail: (...args: unknown[]) => sendEmail(...args),
}))
vi.mock('@/lib/sentry/alert', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/sentry/alert')>()),
  alertOwner: (...args: unknown[]) => alertOwner(...args),
}))
vi.mock('@/lib/logger', () => ({ logger: { info: vi.fn(), notice: vi.fn(), warn: vi.fn(), error: vi.fn() } }))

const { sendContactEmails } = await import('@/lib/email/sender')
const { sendCardMessage } = await import('@/lib/email/card')
const { sendQuoteEmail } = await import('@/lib/email/quote')

const message = { name: 'Ada', email: 'ada@example.com', topic: 'A site', message: 'Hello there, I need a site.' } as Parameters<typeof sendContactEmails>[0]
/** Fails the nth email sent. */
const failing = (n: number) => {
  let sent = 0
  sendEmail.mockImplementation(async () => {
    if (++sent === n) throw new EmailRefusedError('suppressed')
    return `id-${sent}`
  })
}

beforeEach(() => {
  sendEmail.mockReset().mockResolvedValue('id')
  alertOwner.mockReset()
})

describe('sendContactEmails', () => {
  it('succeeds when the message reached the owner and only the auto-reply failed, and tells the owner', async () => {
    failing(2)
    expect(await sendContactEmails(message, { autoReply: true })).toEqual({ success: true, notificationId: 'id-1' })
    expect(sendEmail).toHaveBeenCalledTimes(2)
    expect(alertOwner.mock.calls).toEqual([[expect.stringMatching(/auto-reply was not sent/), { cause: 'suppressed', level: 'warning' }]])
  })

  it("fails when the owner's copy failed, sends no auto-reply, and tells the owner", async () => {
    failing(1)
    expect(await sendContactEmails(message, { autoReply: true })).toMatchObject({ success: false })
    expect(sendEmail).toHaveBeenCalledTimes(1)
    expect(alertOwner.mock.calls).toEqual([[expect.stringMatching(/did not reach you/), { cause: 'suppressed' }]])
  })

  it.each([
    ['site', 'n8builds.dev'],
    ['portfolio', 'portfolio.n8builds.dev'],
  ] as const)('names the %s form in both emails', async (source, domain) => {
    await sendContactEmails(message, { autoReply: true, source })
    expect(sendEmail).toHaveBeenCalledTimes(2)
    for (const [email] of sendEmail.mock.calls) expect(email.text).toContain(`contact form on ${domain}.`)
  })

  it('raises no alert when both go', async () => {
    expect(await sendContactEmails(message, { autoReply: true })).toMatchObject({ success: true })
    expect(alertOwner).not.toHaveBeenCalled()
  })
})

describe('the card and quote forms', () => {
  it('send one email, to the owner, so a failure is a real one; each tells him', async () => {
    failing(1)
    expect(await sendCardMessage({ name: 'Ada', email: 'ada@example.com', phone: '', note: '' } as Parameters<typeof sendCardMessage>[0])).toMatchObject({ success: false })
    failing(1)
    expect((await sendQuoteEmail('ada@example.com')).success).toBe(false)
    expect(sendEmail).toHaveBeenCalledTimes(2)
    expect(alertOwner).toHaveBeenCalledTimes(2)
    // Nothing about the visitor in any of it.
    expect(JSON.stringify(alertOwner.mock.calls)).not.toMatch(/ada/i)
  })
})
