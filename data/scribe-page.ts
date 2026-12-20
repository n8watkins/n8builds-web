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
 * The promise under the name, with the phrase set in italic: the one place to
 * change it. It promises typing only until voice paste ships (owner,
 * 2026-12-20: Scribe is moving beyond typing, but don't promise voice before
 * it ships); then swap in a line that covers both.
 */
export const SCRIBE_HEADLINE = { lead: 'Talk in any app.', accent: 'It types for you.' } as const

/** The line under the headline: how it works, in one breath. */
export const SCRIBE_SUBLINE = 'Hold Ctrl + Win, talk, let go: the words land at your cursor. Speech becomes text on your own PC, with no account and no subscription.'

/**
 * "What you said / What Scribe pastes": a synthetic sample voice (ElevenLabs,
 * the "River" voice, generated 2026-12-16), and the text Whisper small.en
 * (Scribe's default model family) made of that exact clip. The words carry the
 * clip's own timings, so they light up as it plays, and the text lands in a
 * mock message box when it ends (owner, 2026-12-20: more to play with, less
 * to read).
 */
export type SampleWord = { text: string; start: number; end: number; filler?: boolean }

export const SCRIBE_SAMPLE: {
  src: string
  seconds: number
  label: string
  said: SampleWord[]
  pasted: string
} = {
  src: '/builds/scribe/sample-note.mp3',
  seconds: 7.5,
  label: 'Sample voice, made by a computer.',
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
}

/** The one privacy sentence, and the one line that backs it (Scribe's README, Privacy). */
export const SCRIBE_PRIVACY = {
  sentence: 'Your voice is turned into text on your PC, and the audio never leaves it.',
  detail:
    'Scribe goes online only to download the speech models you pick and to check for updates. GitHub backup and the AI tools are off until you turn them on, and they send text, never audio.',
}

export type RunsOn = { name: string; tag: string; main: boolean; body: string; files?: string }

/**
 * How it runs, plainly (owner, 2026-12-20). Windows is the focus: the native
 * app is the main build, and today's download is the Tauri build until 0.22.
 * Mac and Linux get the earlier Tauri build, which every release still ships
 * (v0.21.2's assets: Scribe_0.21.2_universal.dmg, Scribe_0.21.2_amd64.deb,
 * Scribe_0.21.2_amd64.AppImage), less tested and not the focus.
 */
export const SCRIBE_RUNS: RunsOn[] = [
  {
    name: 'Windows',
    tag: 'Main build',
    main: true,
    body: "The native app, drawn with Slint on Rust, is where the work goes. Today's download is still the earlier Tauri build; the native app takes over from 0.22, starting as a beta.",
  },
  {
    name: 'Mac and Linux',
    tag: 'Less tested',
    main: false,
    body: "The earlier Tauri build. Every release ships it, but it isn't the focus and gets less testing.",
    files: '.dmg, .deb and AppImage',
  },
]

/**
 * "More builds" under Scribe's preview (owner, 2026-12-20): its sibling
 * desktop apps first, then the strongest other build, each with why you'd
 * open it. Every claim is from that build's own page (data/builds.tsx).
 */
export const SCRIBE_MORE: { slug: string; kind: string; why: string }[] = [
  { slug: 'pulse', kind: 'Desktop app', why: 'Processor, memory, graphics and drives as live tiles in your tray. Its panel runs live on its page.' },
  { slug: 'traybay', kind: 'Desktop app', why: 'Your local apps in one tray hub, with the memory and CPU each one costs. Try the hub on its page.' },
  { slug: 'openping', kind: 'Web tool', why: "Uptime checks and public status pages on Cloudflare's free plan, with alerts where you are." },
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
