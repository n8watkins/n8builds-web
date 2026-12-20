/**
 * The words of Scribe's redesigned page, on its preview only
 * (/preview/builds/scribe; owner, 2026-12-16: "I like the aesthetics and the
 * delivery of Cantrip's information"), pending his look. Kept apart from
 * data/builds.tsx so the live page (/builds/scribe) is untouched.
 *
 * Every fact here comes from Scribe's README and CHANGELOG (origin/main,
 * 2026-12-16) or from the sample below; nothing is copied from Cantrip.
 */
import type { HighlightIcon } from '@/lib/highlight-icons'

/**
 * The promise under the name, with the phrase set in italic. The first is
 * shown; the others wait on the owner's pick.
 */
export const SCRIBE_HEADLINES = [
  { lead: 'Talk in any app.', accent: 'It types for you.' },
  { lead: 'Your voice, typed', accent: 'on your own PC.' },
  { lead: 'Dictation that never', accent: 'leaves your PC.' },
] as const

export const SCRIBE_HEADLINE = SCRIBE_HEADLINES[0]

/** The line under the headline: how it works, in one breath. */
export const SCRIBE_SUBLINE = 'Hold Ctrl + Win, talk, let go: the words land at your cursor. Speech becomes text on your own PC, with no account and no subscription.'

/**
 * "What you said / What Scribe pastes": a synthetic sample voice (ElevenLabs,
 * the "River" voice, generated 2026-12-16), and the text Whisper small.en
 * (Scribe's default model family) made of that exact clip. The words carry the
 * clip's own timings, so they light up as it plays.
 */
export type SampleWord = { text: string; start: number; end: number; filler?: boolean }

export const SCRIBE_SAMPLE: {
  src: string
  seconds: number
  label: string
  said: SampleWord[]
  pasted: string
  how: string
} = {
  src: '/builds/scribe/sample-note.mp3',
  seconds: 7.5,
  label: 'A sample voice, made with a text-to-speech service: not a real person.',
  said: [
    { text: 'Okay,', start: 0, end: 0.64 },
    { text: 'um,', start: 0.72, end: 1.12, filler: true },
    { text: 'note', start: 1.52, end: 1.68 },
    { text: 'for', start: 1.76, end: 1.84 },
    { text: 'tomorrow.', start: 1.92, end: 2.48 },
    { text: 'Email', start: 2.96, end: 3.2 },
    { text: 'the', start: 3.24, end: 3.28 },
    { text: 'landlord', start: 3.36, end: 3.76 },
    { text: 'about', start: 3.88, end: 4 },
    { text: 'the', start: 4.04, end: 4.08 },
    { text: 'heater,', start: 4.16, end: 4.8 },
    { text: 'and,', start: 4.96, end: 5.2 },
    { text: 'uh,', start: 5.28, end: 5.44, filler: true },
    { text: 'pick', start: 5.68, end: 5.76 },
    { text: 'up', start: 5.84, end: 5.92 },
    { text: 'the', start: 5.96, end: 6 },
    { text: 'package', start: 6.08, end: 6.4 },
    { text: 'before', start: 6.48, end: 6.8 },
    { text: 'six.', start: 6.88, end: 7.52 },
  ],
  pasted: 'Okay, note for tomorrow. Email the landlord about the heater and pick up the package before six.',
  how: "Whisper's small.en model on this exact clip. The ums are gone and the sentences are punctuated, with nothing sent anywhere.",
}

/** The one privacy sentence, and the one line that backs it (Scribe's README, Privacy). */
export const SCRIBE_PRIVACY = {
  sentence: 'Your voice is turned into text on your PC, and the audio never leaves it.',
  detail:
    'Scribe goes online only to download the speech models you pick and to check for updates. GitHub backup and the AI tools are off until you turn them on, and they send text, never audio.',
}

export type PlatformStatus = { name: string; state: 'Ships' | 'Coming' | 'Paused'; body: string }

/** What ships, plainly (owner, 2026-12-13: Windows only; the native app is coming). */
export const SCRIBE_PLATFORMS: PlatformStatus[] = [
  {
    name: 'Windows',
    state: 'Ships',
    body: "Windows 10 and 11, 64-bit. Today's download is the earlier Tauri build, and it updates itself.",
  },
  {
    name: 'Native Windows app',
    state: 'Coming',
    body: 'The same engine in a Slint window, with no web view. It replaces the Tauri build from 0.22, starting as a beta.',
  },
  {
    name: 'Mac and Linux',
    state: 'Paused',
    body: 'Some early releases had Linux parts. Those builds are paused, and there is no download.',
  },
]

export type ComingFeature = { icon: HighlightIcon; title: string; detail: string }

/**
 * Features still to ship, listed under "What Scribe does" as "Coming soon",
 * with nothing to try in the demo (owner, 2026-12-20: the page should account
 * for voice paste, which is not shipped).
 */
export const SCRIBE_COMING: ComingFeature[] = [
  {
    icon: 'volume',
    title: 'Voice paste',
    detail: 'Add Shift to send your voice itself, as an audio file, into AI chats and terminals.',
  },
]

/** The closing call to action, with its italic phrase. */
export const SCRIBE_CLOSING = { lead: 'Stop typing what', accent: 'you can say.' } as const
