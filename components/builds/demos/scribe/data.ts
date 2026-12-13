/**
 * The Scribe demo's fixed sample data: invented dictations, replacements,
 * models and scripted dictations. Nothing here comes from anyone's real
 * history, and nothing is read from the visitor's PC. Times are fixed and
 * shown in UTC, so the demo reads the same everywhere.
 */
import type { IconType } from 'react-icons'
import {
  LuBookOpen,
  LuCloud,
  LuDatabase,
  LuFileAudio,
  LuGauge,
  LuHistory,
  LuInfo,
  LuKeyboard,
  LuMic,
  LuPalette,
  LuRadio,
  LuShieldCheck,
  LuSlidersHorizontal,
  LuSparkles,
} from 'react-icons/lu'

export type PageId =
  | 'home'
  | 'history'
  | 'transcribe'
  | 'dictation'
  | 'words'
  | 'microphone'
  | 'models'
  | 'hotkeys'
  | 'local-ai'
  | 'github'
  | 'your-data'
  | 'appearance'
  | 'general'
  | 'about'

export interface PageInfo {
  id: PageId
  label: string
  icon: IconType
  /** For the pages the demo does not run: what the page does in the app. */
  about?: string
  /** Words the sidebar search also finds the page by. */
  keywords?: string
}

/** The sidebar, grouped as the app groups it (app/src/lib/navigation.ts, native/ui/frame/sidebar.slint). */
export const NAV: { title: string; pages: PageInfo[] }[] = [
  {
    title: 'Use',
    pages: [
      { id: 'home', label: 'Home', icon: LuGauge, keywords: 'stats hotkeys last transcript' },
      { id: 'history', label: 'History', icon: LuHistory, keywords: 'transcripts notes search archive' },
      {
        id: 'transcribe',
        label: 'Transcribe a file',
        icon: LuFileAudio,
        about: 'Pick an audio or video file and Scribe writes it out on your PC, with the same models and replacements as dictation.',
        keywords: 'audio video file',
      },
    ],
  },
  {
    title: 'Dictation setup',
    pages: [
      {
        id: 'dictation',
        label: 'Dictation',
        icon: LuMic,
        about: 'How a dictation starts and stops, what happens to the text after it (insert at the cursor, copy or save), live transcription and the floating pill.',
        keywords: 'pill live transcription insert cursor',
      },
      { id: 'words', label: 'Words', icon: LuBookOpen, keywords: 'custom words replacements filler' },
      {
        id: 'microphone',
        label: 'Microphone',
        icon: LuRadio,
        about: 'Choose the microphone Scribe records from and watch its level while you speak.',
        keywords: 'input device level',
      },
      { id: 'models', label: 'Models & language', icon: LuDatabase, keywords: 'whisper model language gpu translate' },
      { id: 'hotkeys', label: 'Hotkeys', icon: LuKeyboard, keywords: 'shortcuts keys' },
    ],
  },
  {
    title: 'Connections',
    pages: [
      {
        id: 'local-ai',
        label: 'Local AI',
        icon: LuSparkles,
        about: 'Optional: summarize notes or rewrite selected text with an AI model you run yourself. Off until you set it up.',
        keywords: 'llm summarize transform',
      },
      {
        id: 'github',
        label: 'GitHub backup',
        icon: LuCloud,
        about: 'Optional: back up your history and notes to a private GitHub repository of your own. Off until you connect it.',
        keywords: 'backup sync repository',
      },
    ],
  },
  {
    title: 'App',
    pages: [
      {
        id: 'your-data',
        label: 'Your data',
        icon: LuShieldCheck,
        about: 'How long history and audio clips are kept, export to Markdown, CSV or JSON, and clearing everything. It all stays on your PC.',
        keywords: 'export privacy retention clear',
      },
      { id: 'appearance', label: 'Appearance', icon: LuPalette, keywords: 'theme color pill window size' },
      {
        id: 'general',
        label: 'General',
        icon: LuSlidersHorizontal,
        about: 'Start with Windows, the tray icon, and updates, which Scribe checks against a signature before it installs them.',
        keywords: 'startup updates tray',
      },
      {
        id: 'about',
        label: 'About',
        icon: LuInfo,
        about: 'The version you run, what changed in it, and where to report a problem.',
        keywords: 'version release notes help',
      },
    ],
  },
]

export const PAGES: PageInfo[] = NAV.flatMap((g) => g.pages)
export const pageInfo = (id: PageId) => PAGES.find((p) => p.id === id)!

/* ---------- history ---------- */

export interface Entry {
  id: string
  text: string
  /** When it was dictated, in UTC milliseconds. */
  at: number
  /** Seconds of audio. */
  seconds: number
  /** How long the model took, in milliseconds. */
  ms: number
  /** The model's file name, as the app shows it. */
  model: string
  /** Dictated as a note (the Notes tab). */
  note?: boolean
}

/** The sample "today": Friday, December 11, 2026. */
export const TODAY = Date.UTC(2026, 11, 11)
const at = (day: number, h: number, m: number) => TODAY + day * 86_400_000 + (h * 60 + m) * 60_000

export const wordCount = (text: string) => text.trim().split(/\s+/).filter(Boolean).length

export const SAMPLE_HISTORY: Entry[] = [
  {
    id: 'h8',
    text: 'Can we move the design review to Thursday afternoon? I want one more pass on the onboarding screens before we show them.',
    at: at(0, 16, 41),
    seconds: 9.6,
    ms: 372,
    model: 'small.en-q5_1',
  },
  {
    id: 'h7',
    text: 'Remember to renew the library books on Friday and give the camping stove back to Alex before the weekend.',
    at: at(0, 14, 18),
    seconds: 8.1,
    ms: 351,
    model: 'small.en-q5_1',
  },
  {
    id: 'h6',
    text: 'Idea for the reading list: start with the short stories, then the sea novel everyone keeps recommending.',
    at: at(0, 11, 5),
    seconds: 7.9,
    ms: 344,
    model: 'small.en-q5_1',
    note: true,
  },
  {
    id: 'h5',
    text: 'Draft for the neighborhood newsletter: the community garden needs volunteers on Sunday morning. Bring gloves, a water bottle and a friend if you can. There will be coffee and muffins by the shed.',
    at: at(0, 9, 30),
    seconds: 15.2,
    ms: 498,
    model: 'small.en-q5_1',
  },
  {
    id: 'h4',
    text: 'Order a new filter for the fish tank and check whether the pet store has the smaller net in stock.',
    at: at(-1, 18, 12),
    seconds: 7.4,
    ms: 336,
    model: 'small.en-q5_1',
  },
  {
    id: 'h3',
    text: 'Note to self: the second chapter drags. Cut the train scene and move the letter earlier.',
    at: at(-1, 15, 47),
    seconds: 6.8,
    ms: 329,
    model: 'small.en-q5_1',
    note: true,
  },
  {
    id: 'h2',
    text: 'Thanks for the quick turnaround on the slides. The new chart reads much better, so let us send it out tomorrow morning.',
    at: at(-1, 13, 20),
    seconds: 9.1,
    ms: 364,
    model: 'base.en',
  },
  {
    id: 'h1',
    text: 'Pick a date for the team lunch. Tacos or ramen both work, as long as there is a vegetarian option.',
    at: at(-1, 10, 2),
    seconds: 7.7,
    ms: 241,
    model: 'base.en',
  },
]

/** Words dictated before the sample history, for the "Total words" figure. */
export const EARLIER_WORDS = 48_036

/* ---------- words ---------- */

export interface Replacement {
  id: string
  from: string
  to: string
}

export const SAMPLE_REPLACEMENTS: Replacement[] = [
  { id: 'r1', from: 'get hub', to: 'GitHub' },
  { id: 'r2', from: 'type script', to: 'TypeScript' },
  { id: 'r3', from: 'sequel light', to: 'SQLite' },
  { id: 'r4', from: 'whisper c p p', to: 'whisper.cpp' },
  { id: 'r5', from: 'v s code', to: 'VS Code' },
  { id: 'r6', from: 'nate builds', to: 'n8builds' },
]

export const SAMPLE_CUSTOM_WORDS = 'Scribe, whisper.cpp, Vulkan, TypeScript, SQLite, n8builds'
export const CUSTOM_WORDS_LIMIT = 450
export const SAMPLE_FILLERS = 'um, umm, uh, uhh, er, erm, hmm'

/** Say the left, get the right: whole words, any case, longest first. */
export function applyReplacements(text: string, list: Replacement[]): string {
  let out = text
  for (const r of [...list].sort((a, b) => b.from.length - a.from.length)) {
    const from = r.from.trim()
    if (!from) continue
    const pattern = new RegExp(`(?<![\\w])${from.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+')}(?![\\w])`, 'gi')
    out = out.replace(pattern, r.to)
  }
  return out
}

/* ---------- models ---------- */

export interface Model {
  id: string
  name: string
  file: string
  /** Size on disk in MiB. */
  mib: number
  multilingual: boolean
  accuracy: number
  speed: number
  downloaded: boolean
  recommended?: boolean
  /** Typical time to transcribe a short dictation, for the sample History. */
  ms: number
}

export const MODELS: Model[] = [
  { id: 'base.en', name: 'Base English', file: 'ggml-base.en.bin', mib: 142, multilingual: false, accuracy: 2, speed: 4, downloaded: true, ms: 236 },
  { id: 'small.en-q5_1', name: 'Small English Q5_1', file: 'ggml-small.en-q5_1.bin', mib: 181, multilingual: false, accuracy: 3, speed: 3, downloaded: true, recommended: true, ms: 368 },
  { id: 'large-v3-turbo-q5_0', name: 'Large v3 Turbo Q5_0 (Multilingual)', file: 'ggml-large-v3-turbo-q5_0.bin', mib: 547, multilingual: true, accuracy: 5, speed: 2, downloaded: true, ms: 684 },
  { id: 'tiny.en', name: 'Tiny English', file: 'ggml-tiny.en.bin', mib: 75, multilingual: false, accuracy: 1, speed: 5, downloaded: false, ms: 158 },
  { id: 'small.en', name: 'Small English', file: 'ggml-small.en.bin', mib: 466, multilingual: false, accuracy: 3, speed: 2, downloaded: false, ms: 512 },
  { id: 'medium.en-q5_0', name: 'Medium English Q5_0', file: 'ggml-medium.en-q5_0.bin', mib: 515, multilingual: false, accuracy: 4, speed: 2, downloaded: false, ms: 790 },
  { id: 'tiny', name: 'Tiny (Multilingual)', file: 'ggml-tiny.bin', mib: 75, multilingual: true, accuracy: 1, speed: 5, downloaded: false, ms: 162 },
  { id: 'base', name: 'Base (Multilingual)', file: 'ggml-base.bin', mib: 142, multilingual: true, accuracy: 2, speed: 4, downloaded: false, ms: 244 },
  { id: 'small', name: 'Small (Multilingual)', file: 'ggml-small.bin', mib: 466, multilingual: true, accuracy: 3, speed: 2, downloaded: false, ms: 520 },
  { id: 'large-v3-turbo', name: 'Large v3 Turbo (Multilingual)', file: 'ggml-large-v3-turbo.bin', mib: 1536, multilingual: true, accuracy: 5, speed: 1, downloaded: false, ms: 1120 },
  { id: 'large-v3', name: 'Large v3 (Multilingual)', file: 'ggml-large-v3.bin', mib: 2952, multilingual: true, accuracy: 5, speed: 1, downloaded: false, ms: 2210 },
]

export const modelById = (id: string) => MODELS.find((m) => m.id === id) ?? MODELS[1]

export const fmtMib = (mib: number) => (mib >= 1024 ? `${(mib / 1024).toFixed(1)} GiB` : `${mib} MiB`)

export const LANGUAGES = [
  { id: 'en', label: 'English' },
  { id: 'auto', label: 'Auto-detect' },
  { id: 'es', label: 'Spanish' },
  { id: 'fr', label: 'French' },
  { id: 'de', label: 'German' },
  { id: 'pt', label: 'Portuguese' },
  { id: 'ja', label: 'Japanese' },
]

/* ---------- hotkeys ---------- */

export const HOTKEYS = [
  { label: 'Hold to talk', keys: 'Ctrl + Win', what: 'Hold the keys and talk; let go and the words land at your cursor.' },
  { label: 'Toggle dictation', keys: '~ (tilde)', what: 'Press once to start, again to stop.' },
  { label: 'Paste last transcript', keys: 'Ctrl + Alt + V', what: 'Types the last transcript again where your cursor is.' },
  { label: 'Open Scribe', keys: 'Ctrl + Alt + F', what: 'Brings this window up from the tray.' },
  { label: 'Discard recording', keys: 'Ctrl + Alt + X', what: 'Throws the running dictation away.' },
  { label: 'Transform selection', keys: 'Ctrl + Alt + R', what: 'Rewrites the selected text with Local AI, when it is set up.' },
]

/* ---------- scripted dictations ---------- */

/** A dictation the demo plays: its phrases, each heard at a moment after the start (ms). */
export interface Script {
  phrases: { at: number; text: string }[]
}

// The first one says three replacements out loud, so its text lands corrected.
export const SCRIPTS: Script[] = [
  {
    phrases: [
      { at: 700, text: 'Push the type script fix' },
      { at: 1700, text: 'to get hub before lunch,' },
      { at: 2900, text: 'then ask Jordan to look over' },
      { at: 3900, text: 'the new sequel light schema.' },
    ],
  },
  {
    phrases: [
      { at: 700, text: 'Pick up oat milk,' },
      { at: 1500, text: 'two lemons and coffee filters' },
      { at: 2600, text: 'on the way home,' },
      { at: 3400, text: 'and call the bike shop about the brakes.' },
    ],
  },
  {
    phrases: [
      { at: 700, text: 'Book club moves to the first Tuesday.' },
      { at: 2000, text: 'Bring the sea novel,' },
      { at: 2900, text: 'and somebody please bring snacks.' },
    ],
  },
]

/** How long each part of a dictation takes in the demo (ms). */
export const TIMING = {
  /** After the last phrase, the hotkey is let go. */
  release: 900,
  transcribing: 900,
  /** The pill shows "Transcribed" and the text, then goes. */
  confirm: 2800,
  /** "Nothing heard" stays this long. */
  nothing: 1800,
}

export const scriptEnd = (s: Script) => s.phrases[s.phrases.length - 1].at + TIMING.release

/* ---------- formatting ---------- */

const dateFmt = new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' })
export const fmtWhen = (ms: number) => dateFmt.format(ms)
/** For the date filters: YYYY-MM-DD in UTC. */
export const isoDay = (ms: number) => new Date(ms).toISOString().slice(0, 10)
export const fmtNumber = (n: number) => n.toLocaleString('en-US')
