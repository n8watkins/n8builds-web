/**
 * The words only Scribe's page has (/builds/scribe,
 * components/builds/scribe/ScribePage.tsx; owner, 2026-12-16: "I like the
 * aesthetics and the delivery of Cantrip's information"). What the page shares
 * with the rest of the site (why, features, stack, log lines) is Scribe's
 * entry in data/builds.tsx.
 *
 * Every fact here comes from Scribe's README and CHANGELOG (origin/main,
 * 2026-12-16) or from the sample below; nothing is copied from Cantrip.
 */
import type { HighlightIcon } from '@/lib/highlight-icons'

/**
 * Whether the Scribe people download can paste your voice. False until 0.22.0
 * is the stable release: the live page then says "Coming soon", and only
 * /preview/builds/scribe-voice shows the page with voice paste on it (owner,
 * 2026-12-27). Release day is this one switch; docs/DECISIONS.md lists the
 * lines elsewhere on the site that change with it.
 */
export const SCRIBE_VOICE_PASTE_SHIPPED = false

/**
 * The promise under the name, with the phrase set in italic. It promises
 * typing only until voice paste ships (owner, 2026-12-20: Scribe is moving
 * beyond typing, but don't promise voice before it ships); the line for both
 * is in SCRIBE_WITH_VOICE.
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
  /** What Scribe names this recording when it pastes it: the text's first six words, up to 40 characters (Scribe's voice_files.rs). */
  file: string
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
  file: 'Okay, note for tomorrow. Email the.wav',
}

/** The one privacy sentence, and the one line that backs it (Scribe's README, Privacy). */
export const SCRIBE_PRIVACY = {
  sentence: 'Your voice is turned into text on your PC, and the audio never leaves it.',
  detail:
    'Scribe goes online only to download the speech models you pick and to check for updates. GitHub backup and the AI tools are off until you turn them on, and they send text, never audio.',
}

/** Beside the download's version and size, since Windows asks (Scribe's docs/install/windows.md: no code-signing certificate). */
export const SCRIBE_SMARTSCREEN = "The installer isn't code signed, so Windows SmartScreen warns on the first install: choose More info, then Run anyway."

/**
 * How it's built and what that means for a download (it took in "How it runs",
 * owner, 2026-12-21). The Tauri-to-native line is said here and nowhere else
 * on the page. Facts from Scribe's README, docs/install/windows.md and the
 * v0.21.2 release (checked 2026-12-21): the updater installs the .exe only,
 * an MSI copy links to the release, and Mac and Linux are paused at 0.21.2.
 */
export const SCRIBE_BUILT = {
  today: "Today's download is the earlier Tauri build; the native app replaces it from 0.22, starting as a beta.",
  updates: 'Copies installed with the regular Windows setup update themselves. MSI, Mac and Linux copies do not.',
  otherSystems: {
    body: 'Paused. The last version still works, but gets no updates for now.',
    link: 'Get 0.21.2 on GitHub',
    href: 'https://github.com/n8watkins/scribe/releases/tag/v0.21.2',
  },
} as const

export type MoreBuild = {
  slug: string
  kind: string
  /** Why you'd open it: one reason, different on every card. */
  why: string
  /** The app itself, filling the frame. */
  still: string
  /** Played over the still on hover or focus. Only a clip of the app in use, edge to edge (owner, 2026-12-21). */
  clip?: { webm: string; mp4: string }
}

/**
 * "More that runs on your PC" (owner, 2026-12-21). Every claim is from that
 * build's own entry (data/builds.tsx). Pulse's and Traybay's stills are their
 * real windows on sample data, taken from their own web demos; their tour
 * clips show a small window beside a feature list, so they are not used.
 */
export const SCRIBE_MORE: MoreBuild[] = [
  {
    slug: 'pulse',
    kind: 'Desktop app',
    why: "See what's eating your memory, from a tray panel that uses about 7 MB while hidden.",
    still: '/builds/pulse/card-compact-dark.webp',
  },
  {
    slug: 'traybay',
    kind: 'Desktop app',
    why: 'Swap a tray full of icons for one, and start or stop each local app from it.',
    still: '/builds/traybay/card-hub-dark.webp',
  },
  {
    slug: 'voicedock',
    kind: 'Chrome extension',
    why: "Scribe's opposite: highlight text on a web page, and a voice on your own PC reads it aloud.",
    still: '/builds/voicedock/clip-poster.webp',
    clip: { webm: '/builds/voicedock/clip.webm', mp4: '/builds/voicedock/clip.mp4' },
  },
]

export type ComingFeature = { icon: HighlightIcon; title: string; detail: string }

/**
 * Features still to ship, listed under "What Scribe does" as "Coming soon",
 * with nothing to try in the demo (owner, 2026-12-20: the page should account
 * for voice paste, which is not shipped). Voice paste is described as it is
 * built (Scribe's crates/scribe-core/src/send_voice.rs, 2026-12-27): a terminal
 * always gets the words, never the sound file. What GPT-6.3 Astra takes in is
 * OpenAI's own: https://help.openai.com/en/articles/20001743-analyze-uploaded-audio-with-audio-understanding
 */
export const SCRIBE_COMING: ComingFeature[] = [
  {
    icon: 'volume',
    title: 'Voice paste',
    detail:
      'Tap Shift while you talk to paste your recording as a .wav file instead of text. An AI that can listen, like GPT-6.3 Astra, then hears how you said it.',
  },
]

/** The page's words that depend on voice paste: as Scribe is today, and as it is once 0.22.0 is out. */
type ScribeWords = {
  headline: { lead: string; accent: string }
  subline: string
  privacy: { sentence: string; detail: string }
  /** What the download is (under How it's built). */
  download: string
  /** Voice paste's row under "What Scribe does", once it is one of the features. */
  feature?: ComingFeature
  coming: ComingFeature[]
}

export const SCRIBE_TODAY: ScribeWords = {
  headline: SCRIBE_HEADLINE,
  subline: SCRIBE_SUBLINE,
  privacy: SCRIBE_PRIVACY,
  download: SCRIBE_BUILT.today,
  coming: SCRIBE_COMING,
}

/** Facts from Scribe's README and docs/NATIVE-PHASE4.md (origin/main, 2026-12-27): 0.22.0 is the first stable native app, and the first with voice paste. */
export const SCRIBE_WITH_VOICE: ScribeWords = {
  // Where the phrase takes two lines, they are "As text, or" and "as your voice."
  headline: { lead: 'Talk in any app.', accent: 'As text, or as\u00a0your\u00a0voice.' },
  subline:
    'Hold Ctrl + Win, talk, let go: the words land at your cursor. Tap Shift while you talk, and your recording lands there instead. Speech becomes text on your own PC, with no account and no subscription.',
  privacy: {
    sentence: 'The audio stays on your PC, unless you paste your recording somewhere yourself.',
    detail:
      'A recording you paste goes to the app you paste it into, like any file you attach. Scribe itself goes online only to download the speech models you pick and to check for updates. GitHub backup and the AI tools are off until you turn them on, and they send text, never audio.',
  },
  download: 'The download is the native app, new in 0.22. It replaces the earlier Tauri build.',
  feature: { icon: 'volume', title: 'Voice paste', detail: 'Tap Shift to paste your recording' },
  coming: [],
}

/**
 * The section on voice paste (owner, 2026-12-27: "explaining how astra is multi
 * modal"). How it works is Scribe's own code (send_voice.rs, output.rs). What
 * the models take in is from their makers' pages, read on 2026-12-27:
 * - https://help.openai.com/en/articles/20001743-analyze-uploaded-audio-with-audio-understanding
 * - https://help.openai.com/en/articles/8555545
 * - https://developers.openai.com/api/docs/guides/audio-understanding
 * Google's page says the Gemini app takes audio files and names no formats, so
 * the page doesn't say it takes a .wav. Claude's help page lists no audio
 * files, so the page never says or implies that Claude can listen.
 */
export const SCRIBE_VOICE = {
  heading: { lead: 'Let the AI', accent: 'hear you.' },
  why: 'Text keeps your words and drops how you said them: the tone, the pauses, the word you leaned on. Some AI models are multimodal, which means they take in sound as well as text, and GPT-6.3 Astra is one. Scribe gives them your recording, so they hear you, not a transcript.',
  steps: [
    { do: 'Start talking.', then: 'Hold Ctrl + Win, the same as for text.' },
    { do: 'Tap Shift.', then: 'The pill turns green. Tap again to go back to text.' },
    { do: 'Let go.', then: 'The recording lands in the chat as a .wav file.' },
  ],
  where: [
    {
      term: 'Who can listen',
      detail:
        'GPT-6.3 Astra can, in ChatGPT Work and Codex, on the Plus, Pro, Business and Enterprise plans but not on Free. An ordinary ChatGPT chat only turns a recording into text, where it takes one at all. The Gemini app takes audio files too.',
      link: { label: "OpenAI's guide", href: 'https://help.openai.com/en/articles/20001743-analyze-uploaded-audio-with-audio-understanding' },
    },
    {
      term: 'Everywhere else',
      detail: "A terminal always gets the words. So does an app that doesn't take files, about 3 seconds later.",
    },
  ],
} as const

/** The closing call to action, with its italic phrase. */
export const SCRIBE_CLOSING = { lead: 'Stop typing what', accent: 'you can say.' } as const
