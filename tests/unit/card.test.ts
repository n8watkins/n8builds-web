import { describe, expect, it } from 'vitest'
import { CARD, buildVCard, cardSource, cardUrl, primaryActions, type CardConfig } from '@/lib/card'
import { whoami } from '@/data/loadout'
import { cardMessageSchema } from '@/lib/validations/card'
import { cardMessageSubject, createCardMessageHtml, createCardMessageText } from '@/lib/email/card'
import { qrSvg } from '@/lib/qr'

const withPhone: CardConfig = { ...CARD, phone: '+15550100000' }

describe('the card config', () => {
  it('uses the professional address and no phone number yet', () => {
    expect(CARD.email).toBe('nate@n8builds.dev')
    expect(CARD.phone).toBeUndefined()
  })

  it("keeps the line under the name the same as the homepage hero's whoami", () => {
    expect(CARD.line).toBe(whoami.join(' '))
  })
})

describe('primary actions', () => {
  it('are Save contact, Send me yours and Email while no phone is set', () => {
    expect(primaryActions(CARD)).toEqual(['save', 'send', 'email'])
  })

  it('add Call and Text, after Save contact, once a phone is set', () => {
    expect(primaryActions(withPhone)).toEqual(['save', 'call', 'text', 'send', 'email'])
  })
})

describe('buildVCard', () => {
  const vcard = buildVCard(CARD)

  it('is vCard 3.0 with CRLF line endings', () => {
    expect(vcard.startsWith('BEGIN:VCARD\r\nVERSION:3.0\r\n')).toBe(true)
    expect(vcard.endsWith('END:VCARD\r\n')).toBe(true)
    expect(vcard.replace(/\r\n/g, '')).not.toContain('\n')
  })

  it('has the exact fields, and no phone line while none is set', () => {
    expect(vcard.split('\r\n')).toEqual([
      'BEGIN:VCARD',
      'VERSION:3.0',
      'N:Watkins;Nathan;;;',
      'FN:Nathan Watkins',
      'TITLE:AI-first software developer',
      'EMAIL;TYPE=INTERNET,WORK:nate@n8builds.dev',
      'URL:https://n8builds.dev',
      'item1.URL:https://linkedin.com/in/n8watkins',
      'item1.X-ABLabel:LinkedIn',
      'item2.URL:https://github.com/n8watkins',
      'item2.X-ABLabel:GitHub',
      'item3.URL:https://x.com/n8watkins',
      'item3.X-ABLabel:X',
      'END:VCARD',
      '',
    ])
    expect(vcard).not.toContain('TEL')
  })

  it('adds a TEL line once a phone is set', () => {
    expect(buildVCard(withPhone)).toContain('\r\nTEL;TYPE=CELL,VOICE:+15550100000\r\n')
  })

  it('escapes commas, semicolons and backslashes in text values', () => {
    const odd = buildVCard({ ...CARD, firstName: 'A;B', lastName: 'C,D\\E' })
    expect(odd).toContain('N:C\\,D\\\\E;A\\;B;;;')
  })

  it('keeps every line within 75 characters, so no folding is needed', () => {
    for (const line of vcard.split('\r\n')) expect(line.length).toBeLessThanOrEqual(75)
  })
})

describe('card sources', () => {
  it('accepts card, phone and link, and nothing else', () => {
    expect(['card', 'phone', 'link'].map(cardSource)).toEqual(['card', 'phone', 'link'])
    expect(cardSource('qr')).toBeNull()
    expect(cardSource(null)).toBeNull()
  })

  it('tags the card link', () => {
    expect(cardUrl('phone')).toBe('https://n8builds.dev/card?src=phone')
  })
})

describe('the Send me yours schema', () => {
  const valid = { name: 'Ada Lovelace', reach: 'ada@example.com', note: '', turnstile: 't', honeypot: '' }

  it('takes an email address or a phone number in one field', () => {
    expect(cardMessageSchema.safeParse(valid).success).toBe(true)
    expect(cardMessageSchema.safeParse({ ...valid, reach: '+1 (555) 010-0000' }).success).toBe(true)
    expect(cardMessageSchema.safeParse({ ...valid, reach: 'call me' }).success).toBe(false)
    expect(cardMessageSchema.safeParse({ ...valid, reach: '12345' }).success).toBe(false)
  })

  it("keeps the contact form's name rule and the honeypot", () => {
    expect(cardMessageSchema.safeParse({ ...valid, name: 'A' }).success).toBe(false)
    expect(cardMessageSchema.safeParse({ ...valid, name: 'Ada\nLovelace' }).success).toBe(false)
    expect(cardMessageSchema.safeParse({ ...valid, honeypot: 'x' }).success).toBe(false)
  })

  it('caps the note and only knows the three sources', () => {
    expect(cardMessageSchema.safeParse({ ...valid, note: 'a'.repeat(501) }).success).toBe(false)
    expect(cardMessageSchema.safeParse({ ...valid, source: 'phone' }).success).toBe(true)
    expect(cardMessageSchema.safeParse({ ...valid, source: 'elsewhere' }).success).toBe(false)
  })
})

describe('the owner email', () => {
  const message = cardMessageSchema.parse({
    name: "O'Brien",
    reach: '+1 555 010 0000',
    note: '<script>alert(1)</script>',
    source: 'card',
    turnstile: 't',
    honeypot: '',
  })

  it('says it came from the card', () => {
    expect(cardMessageSubject(message)).toBe("📇 From your card: O'Brien")
    expect(createCardMessageText(message)).toContain('Opened from: Your printed card')
  })

  it('escapes what the visitor typed and links a phone number', () => {
    const html = createCardMessageHtml(message)
    expect(html).not.toContain('<script>')
    expect(html).toContain('&lt;script&gt;')
    expect(html).toContain('href="tel:+15550100000"')
  })
})

describe('qrSvg', () => {
  it('draws a square code with its quiet zone', () => {
    const { size, path } = qrSvg('https://n8builds.dev/card?src=phone', { ecc: 'Q' })
    // Version 4 (33 modules) plus a 4-module quiet zone on each side.
    expect(size).toBe(41)
    expect(path.startsWith('M4 4h7v1H4z')).toBe(true)
  })
})
