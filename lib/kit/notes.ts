import { describeValues, exampleHash, readValues, type ExampleMeta, type Values } from './address'

/**
 * The library's notes: Keep, Refine or Drop and a few words per example, with the
 * variations it was set to, saved in this browser only. Copied as plain text, they
 * are how the owner sends picks back from a phone, so the text explains itself.
 */

export const VOTES = ['Keep', 'Refine', 'Drop'] as const
export type Vote = (typeof VOTES)[number]

/** What each vote means, written into the copied text so it reads on its own. */
export const VOTE_MEANINGS: Record<Vote, string> = {
  Keep: 'use it as it is',
  Refine: 'keep it, but change what the note says',
  Drop: 'leave it out',
}

export interface Note {
  vote: Vote | ''
  body: string
  /** The example's variations when the note was last changed. */
  values: Values
}

/** By example id, in the order they were first noted. */
export type Notes = ReadonlyMap<string, Note>

export const NOTES_KEY = 'n8builds.kit.notes.1'
export const MAX_NOTE = 4000

type Store = Pick<Storage, 'getItem' | 'setItem'>

/** Reads saved notes, keeping only well-formed ones for examples that still exist. */
export function parseNotes(raw: string | null, catalog: readonly ExampleMeta[]): Map<string, Note> {
  const notes = new Map<string, Note>()
  let data: unknown
  try {
    data = JSON.parse(raw || '{}')
  } catch {
    return notes
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) return notes
  for (const [id, entry] of Object.entries(data as Record<string, unknown>)) {
    const meta = catalog.find((m) => m.id === id)
    if (!meta || !entry || typeof entry !== 'object') continue
    const { vote, body, values } = entry as Record<string, unknown>
    const v = VOTES.includes(vote as Vote) ? (vote as Vote) : ''
    const b = typeof body === 'string' ? body.slice(0, MAX_NOTE) : ''
    if (!v && !b.trim()) continue
    const settings = values && typeof values === 'object' ? new URLSearchParams(values as Record<string, string>) : new URLSearchParams()
    notes.set(id, { vote: v, body: b, values: readValues(meta.controls, settings) })
  }
  return notes
}

/** A copy of the notes with one example's note set, or removed once it holds nothing. */
export function withNote(notes: Notes, id: string, note: Note): Map<string, Note> {
  const next = new Map(notes)
  if (note.vote || note.body.trim()) next.set(id, { ...note, body: note.body.slice(0, MAX_NOTE) })
  else next.delete(id)
  return next
}

/** Loads the notes; `persistent` is false when this browser will not keep them (private mode, storage blocked). */
export function loadNotes(storage: () => Store | null, catalog: readonly ExampleMeta[]): { notes: Map<string, Note>; persistent: boolean } {
  try {
    const store = storage()
    if (!store) return { notes: new Map(), persistent: false }
    return { notes: parseNotes(store.getItem(NOTES_KEY), catalog), persistent: true }
  } catch {
    return { notes: new Map(), persistent: false }
  }
}

/** Saves the notes; false when they could not be kept past this tab. */
export function saveNotes(storage: () => Store | null, notes: Notes): boolean {
  try {
    const store = storage()
    if (!store) return false
    store.setItem(NOTES_KEY, JSON.stringify(Object.fromEntries(notes)))
    return true
  } catch {
    return false
  }
}

/** All the notes as text to paste into a message: what the votes mean, then each example with its settings, note and link. */
export function notesText(notes: Notes, catalog: readonly ExampleMeta[], pageUrl: string): string {
  const lines = [
    `My notes on the component library (${pageUrl})`,
    VOTES.map((v) => `${v} = ${VOTE_MEANINGS[v]}.`).join(' '),
  ]
  let n = 0
  for (const [id, note] of notes) {
    const meta = catalog.find((m) => m.id === id)
    if (!meta) continue
    n += 1
    lines.push('', `${n}. ${meta.name}: ${note.vote || 'No vote'}`)
    if (meta.controls.length) lines.push(`   Settings: ${describeValues(meta, note.values)}`)
    if (note.body.trim()) lines.push(`   Note: ${note.body.trim().replace(/\s*\n\s*/g, ' / ')}`)
    lines.push(`   Link: ${pageUrl}${exampleHash(meta, note.values)}`)
  }
  if (!n) lines.push('', 'No notes yet.')
  return lines.join('\n')
}
