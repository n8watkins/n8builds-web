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

  it("has its own job title, and the homepage hero's second sentence as the tagline", () => {
    expect(CARD.title).toBe('Applied AI Software Developer')
    expect(CARD.tagline).toBe(whoami[1])
  })

  it('opens his LinkedIn business card from the page, and keeps the plain profile address in the contact file', () => {
    const linkedin = CARD.socials.find((s) => s.label === 'LinkedIn')
    expect(linkedin?.tapUrl).toMatch(/^https:\/\/www\.linkedin\.com\/qr\/[\w-]+$/)
    expect(linkedin?.url).toBe('https://linkedin.com/in/n8watkins')
  })

  it('names what each profile row does', () => {
    expect(CARD.socials.map((s) => s.action)).toEqual(["Let's connect", 'Check out the code', 'Follow me'])
  })

  it('has a newsletter tile that goes to the blog and stays out of the contact file', () => {
    expect(CARD.newsletter).toEqual({ action: 'Read my newsletter', name: "N8's Notions", path: '/blog' })
    expect(buildVCard(CARD)).not.toContain('/blog')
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
      'TITLE:Applied AI Software Developer',
      'EMAIL;TYPE=INTERNET,WORK:nate@n8builds.dev',
      'URL:https://n8builds.dev',
      'item1.URL:https://linkedin.com/in/n8watkins',
      'item1.X-ABLabel:LinkedIn',
      'item2.URL:https://github.com/n8watkins',
      'item2.X-ABLabel:GitHub',
      'item3.URL:https://x.com/n8watkins',
      'item3.X-ABLabel:X',
      'NOTE:I build apps and tools I wish existed.',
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
  const valid = { name: 'Ada Lovelace', email: 'ada@example.com', note: '', turnstile: 't', honeypot: '' }

  it('takes an email address, a phone number or both', () => {
    expect(cardMessageSchema.safeParse(valid).success).toBe(true)
    expect(cardMessageSchema.safeParse({ ...valid, email: '', phone: '+1 (555) 010-0000' }).success).toBe(true)
    expect(cardMessageSchema.safeParse({ ...valid, email: undefined, phone: '+1 (555) 010-0000' }).success).toBe(true)
    expect(cardMessageSchema.safeParse({ ...valid, phone: '+1 (555) 010-0000' }).success).toBe(true)
  })

  it('wants at least one of them, and each one given must be valid', () => {
    expect(cardMessageSchema.safeParse({ ...valid, email: '' }).success).toBe(false)
    expect(cardMessageSchema.safeParse({ ...valid, email: 'call me' }).success).toBe(false)
    expect(cardMessageSchema.safeParse({ ...valid, phone: '12345' }).success).toBe(false)
    expect(cardMessageSchema.safeParse({ ...valid, email: '', phone: 'soon' }).success).toBe(false)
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
    phone: '+1 555 010 0000',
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

  it('shows both the email address and the phone number when both were given', () => {
    const both = cardMessageSchema.parse({ name: 'Ada Lovelace', email: 'ada@example.com', phone: '555 010 0000', turnstile: 't', honeypot: '' })
    const html = createCardMessageHtml(both)
    expect(html).toContain('href="mailto:ada@example.com"')
    expect(html).toContain('href="tel:5550100000"')
    const text = createCardMessageText(both)
    expect(text).toContain('Email:       ada@example.com')
    expect(text).toContain('Phone:       555 010 0000')
  })
})

describe('qrSvg', () => {
  it('draws a square code with its quiet zone', () => {
    const { size, path } = qrSvg('https://n8builds.dev/card?src=phone', { ecc: 'Q' })
    // Version 4 (33 modules) plus a 4-module quiet zone on each side.
    expect(size).toBe(41)
    // The eyes are left out of the path, for the page to draw rounded: the first run starts after the top-left one.
    expect(path.startsWith('M4 4h7v1H4z')).toBe(false)
    expect(Number(/^M(\d+) 4h/.exec(path)?.[1])).toBeGreaterThanOrEqual(12)
  })

  it('gives the three eyes and no hole unless asked', () => {
    const { eyes, hole } = qrSvg('https://n8builds.dev/card?src=phone', { ecc: 'Q' })
    expect(eyes).toEqual([
      [4, 4],
      [30, 4],
      [4, 30],
    ])
    expect(hole).toBeNull()
  })

  it('leaves a centered hole that draws nothing, small enough for the error correction to cover', () => {
    // The two codes on /card/show: [text, level, hole in modules, share of the code the level recovers].
    for (const [text, ecc, holeSize, recovers] of [
      [cardUrl('phone'), 'Q', 9, 0.25],
      [buildVCard(CARD), 'M', 15, 0.15],
      // The Tech for Pros code (lib/card-link.ts techForProsLink): level H, so version 4 like the card links.
      ['https://techforpros.com/card', 'H', 9, 0.3],
    ] as const) {
      const { size, path, hole } = qrSvg(text, { ecc, hole: holeSize })
      const modules = size - 8
      expect(hole).toEqual({ at: (size - holeSize) / 2, size: holeSize })
      // Under a third of what the level can recover, so a scan still has margin for glare and blur.
      expect((holeSize * holeSize) / (modules * modules)).toBeLessThan(recovers / 3)
      // No run of the path starts or ends inside the hole.
      for (const [, x, y, w] of path.matchAll(/M(\d+) (\d+)h(\d+)/g)) {
        const inRows = Number(y) >= hole!.at && Number(y) < hole!.at + holeSize
        const overlaps = Number(x) < hole!.at + holeSize && Number(x) + Number(w) > hole!.at
        expect(inRows && overlaps).toBe(false)
      }
    }
  })
})
