/**
 * Ways into the contact form with a message started, from a link:
 * `/?inquiry=<id>#contact` opens the contact panel in place, on any page
 * (components/ContactForm/ContactPanelLoader.tsx), and on arrival. A preset
 * never overwrites a message the visitor has already typed.
 */
export type ContactPreset = { message: string }

export const CONTACT_PRESETS = {
  // The Tech for Pros ad's old request button (owner, 2026-11-02); the card has its own field now, and this keeps old links working.
  'techforpros-quote': {
    message: "I'd like to claim my free website from Tech for Pros.\n\nMy business and what we do: \nWhere we work: \nAnything you want on the site: ",
  },
} as const satisfies Record<string, ContactPreset>

export type ContactPresetId = keyof typeof CONTACT_PRESETS

export const isContactPresetId = (id: unknown): id is ContactPresetId =>
  typeof id === 'string' && Object.prototype.hasOwnProperty.call(CONTACT_PRESETS, id)
