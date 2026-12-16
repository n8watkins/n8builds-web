/**
 * Ways into the contact form with a message started, from a link:
 * `/?inquiry=<id>#contact` opens the contact panel in place, on any page
 * (components/ContactForm/ContactPanelLoader.tsx), and on arrival. A preset
 * never overwrites a message the visitor has already typed.
 */
export type ContactPreset = { message: string }

export const CONTACT_PRESETS = {
  // The Tech for Pros ad's old "Request a quote" (owner, 2026-11-02); its "Get a quote" goes to the quote field now (round 5), and this keeps old links working.
  'techforpros-quote': {
    message: "I'd like a quote from Tech for Pros.\n\nMy business and what we do: \nWhere we work: \nWhat I need (a website, the follow-up, or both): ",
  },
} as const satisfies Record<string, ContactPreset>

export type ContactPresetId = keyof typeof CONTACT_PRESETS

export const isContactPresetId = (id: unknown): id is ContactPresetId =>
  typeof id === 'string' && Object.prototype.hasOwnProperty.call(CONTACT_PRESETS, id)
