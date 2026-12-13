import { mkdirSync, mkdtempSync, symlinkSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { CARD, buildVCard, cardSource, cardUrl } from '@/lib/card'
import { PAGE, planPages, readPhone, resolveOut } from '@/scripts/card-pdf.mjs'

// Obviously fake numbers (the 555-01xx block); the real ones only ever come from the secrets store.
const BUSINESS = '+15555550100'
const PERSONAL = '+15555550199'

describe('the contact file with a phone override', () => {
  it('is unchanged when no override is given', () => {
    expect(buildVCard(CARD, {})).toBe(buildVCard(CARD))
    expect(buildVCard(CARD)).not.toContain('TEL')
    expect(buildVCard({ ...CARD, phone: BUSINESS })).toContain(`TEL;TYPE=CELL,VOICE:${BUSINESS}\r\n`)
  })

  it('gets the override as its TEL line, and only that number', () => {
    const vcard = buildVCard(CARD, { phone: PERSONAL })
    expect(vcard).toContain(`\r\nTEL;TYPE=CELL,VOICE:${PERSONAL}\r\n`)
    expect(vcard.match(/TEL/g)).toHaveLength(1)
    expect(vcard.replace(/TEL[^\r]*\r\n/, '')).toBe(buildVCard(CARD))
  })

  it('prefers the override to the config', () => {
    const vcard = buildVCard({ ...CARD, phone: BUSINESS }, { phone: PERSONAL })
    expect(vcard).toContain(PERSONAL)
    expect(vcard).not.toContain(BUSINESS)
  })
})

describe('the card PDF source tag', () => {
  it('is a known source, so /card?src=pdf is recognized', () => {
    expect(cardSource('pdf')).toBe('pdf')
    expect(cardUrl('pdf')).toBe('https://n8builds.dev/card?src=pdf')
  })
})

describe('reading a phone number', () => {
  it('accepts E.164 and trims it', () => {
    expect(readPhone('X', BUSINESS)).toBe(BUSINESS)
    expect(readPhone('X', `  ${PERSONAL}\n`)).toBe(PERSONAL)
  })

  it('treats unset and blank as not set', () => {
    expect(readPhone('X', undefined)).toBe('')
    expect(readPhone('X', '   ')).toBe('')
  })

  it.each(['5555550100', '+0555550100', '+1 555 555 0100', '+1(555)5550100', '+1555555', '+1555555501001234', '+1555abc0100', 'tel:+15555550100'])('rejects %s without echoing it', (bad) => {
    expect(() => readPhone('CARD_PHONE_BUSINESS', bad)).toThrow(/CARD_PHONE_BUSINESS is not a valid E\.164 number/)
    try {
      readPhone('CARD_PHONE_BUSINESS', bad)
    } catch (error) {
      expect((error as Error).message).not.toContain(bad)
    }
  })
})

describe('which pages the PDF has', () => {
  const link = cardUrl('pdf')

  it('has the link page first, then the business and the personal contact', () => {
    const { pages, skipped } = planPages({ business: BUSINESS, personal: PERSONAL }, link)
    expect(pages.map((p) => p.caption)).toEqual(['Open my card', 'n8builds contact', 'Personal contact'])
    expect(pages[0]).toMatchObject({ kind: 'link', text: link })
    expect(pages[1]).toMatchObject({ kind: 'contact', phone: BUSINESS })
    expect(pages[2]).toMatchObject({ kind: 'contact', phone: PERSONAL })
    expect(skipped).toEqual([])
  })

  it('leaves out a contact page whose number is missing, and says which', () => {
    expect(planPages({ personal: PERSONAL }, link)).toMatchObject({ skipped: ['business'], pages: [{ id: 'link' }, { id: 'personal' }] })
    expect(planPages({ business: BUSINESS }, link)).toMatchObject({ skipped: ['personal'], pages: [{ id: 'link' }, { id: 'business' }] })
  })

  it('still makes the link page with no numbers', () => {
    const { pages, skipped } = planPages({}, link)
    expect(pages.map((p) => p.id)).toEqual(['link'])
    expect(skipped).toEqual(['business', 'personal'])
  })

  it('is phone-screen shaped, 6:13 like 1080 x 2340', () => {
    expect(PAGE.width / PAGE.height).toBeCloseTo(1080 / 2340, 4)
  })
})

describe('where the PDF may be written', () => {
  const root = resolve(__dirname, '../..')

  it('refuses the repository root and anything inside it', () => {
    expect(() => resolveOut(join(root, 'n8-card.pdf'), root)).toThrow(/outside the repository/)
    expect(() => resolveOut(join(root, 'public/card.pdf'), root)).toThrow(/outside the repository/)
    expect(() => resolveOut(join(root, 'new-folder/deeper/card.pdf'), root)).toThrow(/outside the repository/)
    expect(() => resolveOut(root, root)).toThrow(/outside the repository/)
  })

  it('refuses a path that climbs back into the repository', () => {
    expect(() => resolveOut(`${root}/tests/../x.pdf`, root)).toThrow(/outside the repository/)
  })

  it('refuses a symlink that leads into the repository', () => {
    const dir = mkdtempSync(join(tmpdir(), 'card-pdf-test-'))
    const link = join(dir, 'link')
    symlinkSync(root, link)
    expect(() => resolveOut(join(link, 'x.pdf'), root)).toThrow()
  })

  it('refuses a folder in another git checkout', () => {
    // Another clone or worktree of the repo is as bad as this one: any folder with a .git above it.
    const clone = mkdtempSync(join(tmpdir(), 'card-pdf-test-'))
    mkdirSync(join(clone, '.git'))
    expect(() => resolveOut(join(clone, 'deeper', 'x.pdf'), root)).toThrow(/git checkout/)
  })

  it('accepts a path outside every repository, and requires .pdf', () => {
    const dir = mkdtempSync(join(tmpdir(), 'card-pdf-test-'))
    mkdirSync(join(dir, 'sub'))
    expect(resolveOut(join(dir, 'sub', 'n8-card.pdf'), root)).toBe(join(dir, 'sub', 'n8-card.pdf'))
    expect(resolveOut(join(dir, 'not-yet', 'n8-card.pdf'), root)).toBe(join(dir, 'not-yet', 'n8-card.pdf'))
    expect(() => resolveOut(join(dir, 'n8-card.txt'), root)).toThrow(/\.pdf/)
  })
})
