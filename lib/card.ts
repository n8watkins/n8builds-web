import { LINKEDIN_URL } from '@/lib/links'
import { X_PROFILE } from '@/lib/x-profile'

/**
 * The networking card (/card, /card/show and the .vcf), one config for all of
 * them (owner, 2026-12-02; docs/DECISIONS.md, "Networking card").
 *
 * Only professional details belong here. `phone` stays unset in the repo:
 * /card fills it in per request, from the Worker's secrets, with the number of
 * the visit's card token (lib/card-token.ts, lib/card-phone.ts), and Call,
 * Text and the vCard's TEL line appear only when it is set.
 */
export interface CardSocial {
  /** The network's name: the icon key on the page and the URL's label in the contact file. */
  label: string
  /** What tapping the row does, as the row's own words ("Let's connect"). */
  action: string
  /** The plain profile address, for the contact file. */
  url: string
  /** Where the row on /card goes, when that is not the plain profile address. */
  tapUrl?: string
  handle: string
}

export interface CardConfig {
  firstName: string
  lastName: string
  /** The job title under the name, and the contact file's TITLE. The same words as his LinkedIn headline. */
  title: string
  /** The line under the title, and the contact file's NOTE. */
  tagline: string
  email: string
  site: string
  /** A professional number in E.164 form (+15551234567); unset hides Call and Text. */
  phone?: string
  socials: CardSocial[]
  /** The newsletter tile beside the profiles on /card. Not a profile, so it stays out of the contact file. */
  newsletter: { action: string; name: string; path: string }
  /** Everything brand-specific about the card and its app, so a second brand is a second config (see CardBrand). */
  brand: CardBrand
}

/**
 * A brand's look and wiring for the card (/card) and the card app
 * (/card/show): its name, mark, colors, the app's manifest and the Worker
 * secrets that hold its numbers. The owner wants a Tech for Pros version of
 * the same app later (2026-12-13): that is a second CardConfig with its own
 * brand, not a fork of the components. (The pages' accent classes are still
 * the site's cyan; a second brand would move them here too.)
 */
export interface CardBrand {
  /** The brand's name beside its mark in the headers ("n8builds.dev"). */
  siteLabel: string
  /** The brand mark (public/), with its pixel size for next/image: in the headers, the lock and the middle of each QR code. */
  mark: { src: string; width: number; height: number }
  /** The installed app (app/card/show/manifest.webmanifest). */
  app: {
    name: string
    shortName: string
    description: string
    /** The status bar and the splash screen, also the QR codes' ink. */
    themeColor: string
    backgroundColor: string
    icons: { src: string; sizes: string }[]
  }
  /** The Worker secrets that hold this brand's numbers, per card kind (lib/card-phone.ts). */
  phoneSecrets: { business: string; personal: string }
}

/**
 * The link inside the QR code on the owner's LinkedIn business card (LinkedIn
 * app, profile, "Business card"; read from his screenshot, 2026-12-08). In the
 * LinkedIn app it opens his card, where the visitor can connect and keep it;
 * in a browser LinkedIn redirects it to his profile. If LinkedIn ever stops
 * answering it, set the LinkedIn row's `tapUrl` back to nothing.
 */
const LINKEDIN_CARD_URL =
  'https://www.linkedin.com/qr/AQA-0c7BMNgvHHqbHjGHLAwgsSHSJEv0bsgaoSbeQy6QWZFrVdNV9deh5E-hVzbqJGcwV_N2S2W2EWB4lAIzFqylkuQAsZqavQ'

export const CARD: CardConfig = {
  firstName: 'Nathan',
  lastName: 'Watkins',
  title: 'Full Stack Software Developer',
  // The second sentence of the hero's whoami (data/loadout.tsx); tests/unit/card.test.ts keeps them the same.
  tagline: 'I build apps and tools I wish existed.',
  email: 'nate@n8builds.dev',
  site: 'https://n8builds.dev',
  socials: [
    // The owner's own words for each row (2026-12-08); the icon and the handle say which network it is.
    { label: 'LinkedIn', action: "Let's connect", url: LINKEDIN_URL, tapUrl: LINKEDIN_CARD_URL, handle: 'in/n8watkins' },
    { label: 'GitHub', action: 'Check out the code', url: 'https://github.com/n8watkins', handle: 'n8watkins' },
    { label: 'X', action: 'Follow me', url: X_PROFILE.url, handle: `@${X_PROFILE.handle}` },
  ],
  // The fourth tile, so the links make a two by two grid (owner, 2026-12-08). The signup is at the top of the blog.
  newsletter: { action: 'Read my newsletter', name: "N8's Notions", path: '/blog' },
  brand: {
    siteLabel: 'n8builds.dev',
    mark: { src: '/brand/n8-mark.png', width: 1086, height: 826 },
    app: {
      name: "Nathan's card",
      shortName: 'My card',
      description: 'Show my card: a QR code to a fresh link, business or personal.',
      // The site's dark blue (--color-darkBlue).
      themeColor: '#050812',
      backgroundColor: '#050812',
      icons: [
        { src: '/tab/n8-icon-192.png', sizes: '192x192' },
        { src: '/tab/n8-icon.png', sizes: '512x512' },
      ],
    },
    phoneSecrets: { business: 'CARD_PHONE_BUSINESS', personal: 'CARD_PHONE_PERSONAL' },
  },
}

export const fullName = (card: CardConfig) => `${card.firstName} ${card.lastName}`

/** The title and the tagline as one sentence pair, for share text and the page description. */
export const cardSummary = (card: CardConfig) => `${card.title}. ${card.tagline}`

/** Where a /card visit came from: the printed card's QR, the owner's phone, a shared link, or the PDF on his phone (scripts/card-pdf.mjs). */
export const CARD_SOURCES = ['card', 'phone', 'link', 'pdf'] as const
export type CardSource = (typeof CARD_SOURCES)[number]

export function cardSource(value: string | null | undefined): CardSource | null {
  return (CARD_SOURCES as readonly string[]).includes(value ?? '') ? (value as CardSource) : null
}

/**
 * The card's address with its source tag. Only `?src=card` (the printed card)
 * and `?src=pdf` (the PDF) still open it, as the printed kind
 * (lib/card-token.ts cardAccess); every other visit needs a card token.
 */
export const cardUrl = (source: CardSource, site = CARD.site) => `${site}/card?src=${source}`

/** The served contact file (app/card/nathan-watkins.vcf/route.ts). */
export const VCARD_PATH = '/card/nathan-watkins.vcf'
export const VCARD_FILENAME = 'nathan-watkins.vcf'

export type PrimaryAction = 'save' | 'send' | 'email' | 'call' | 'text'

/** The card's primary actions, in order. Call and Text only when a phone number is set. */
export function primaryActions(card: CardConfig): PrimaryAction[] {
  return card.phone ? ['save', 'call', 'text', 'send', 'email'] : ['save', 'send', 'email']
}

/** Escapes a vCard 3.0 text value (RFC 2426 section 4). */
function escapeText(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;')
}

/**
 * The contact as vCard 3.0 text, CRLF line endings. Each profile is a labeled
 * URL (itemN.URL plus X-ABLabel, which iOS shows as the label and Android
 * imports as a website). No photo, so the same text fits in a QR code.
 *
 * `phone` overrides the config's number for one contact file. The site passes
 * the numbers it reads at runtime from the Worker's secrets (lib/card-phone.ts)
 * and scripts/card-pdf.mjs the ones from the secrets store, so they stay out
 * of the repo and the built site.
 */
export function buildVCard(card: CardConfig, { phone = card.phone }: { phone?: string } = {}): string {
  const lines = [
    'BEGIN:VCARD',
    'VERSION:3.0',
    `N:${escapeText(card.lastName)};${escapeText(card.firstName)};;;`,
    `FN:${escapeText(fullName(card))}`,
    `TITLE:${escapeText(card.title)}`,
    `EMAIL;TYPE=INTERNET,WORK:${card.email}`,
    ...(phone ? [`TEL;TYPE=CELL,VOICE:${phone}`] : []),
    `URL:${card.site}`,
    ...card.socials.flatMap((s, i) => [`item${i + 1}.URL:${s.url}`, `item${i + 1}.X-ABLabel:${escapeText(s.label)}`]),
    `NOTE:${escapeText(card.tagline)}`,
    'END:VCARD',
  ]
  return `${lines.join('\r\n')}\r\n`
}
