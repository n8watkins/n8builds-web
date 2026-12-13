/**
 * The Scribe demo's state and every change to it, as one pure reducer (unit
 * tested in tests/unit/scribe-demo-state.test.ts): the open page, the sample
 * history, words and models, the look, and a scripted dictation that runs on
 * the demo's own clock (`advance`), so it pauses when the demo is off screen.
 * Nothing is saved: a reset is a fresh `initialState()`.
 */
import {
  CUSTOM_WORDS_LIMIT,
  EARLIER_WORDS,
  MODELS,
  SAMPLE_CUSTOM_WORDS,
  SAMPLE_FILLERS,
  SAMPLE_HISTORY,
  SAMPLE_REPLACEMENTS,
  SCRIPTS,
  TIMING,
  TODAY,
  applyReplacements,
  modelById,
  scriptEnd,
  wordCount,
  type Entry,
  type PageId,
  type Replacement,
} from './data'
import type { CustomColors, ThemeName } from './theme'

export type Phase = 'idle' | 'recording' | 'transcribing' | 'done' | 'nothing'

export interface Dictation {
  phase: Phase
  /** Milliseconds into the phase. */
  t: number
  /** Which script plays (SCRIPTS). */
  script: number
  /** Phrases heard so far. */
  heard: number
  /** How long the recording ran, in ms (set when it stops). */
  length: number
  /** The finished text, once transcribed. */
  text: string
}

export interface PillColors {
  bar: string
  note: string
  bg: string
}

export interface DemoState {
  page: PageId
  /** History's open tab. */
  historyTab: 'dictations' | 'notes'
  history: Entry[]
  /** Home's Clear empties the Last transcript card until the next dictation. */
  lastCleared: boolean
  replacements: Replacement[]
  customWords: string
  fillerOn: boolean
  fillers: string
  theme: ThemeName
  /** The visitor's own theme while the Seven themes scene shows Emerald. */
  themeBefore: ThemeName | null
  custom: CustomColors
  pill: PillColors
  model: string
  language: string
  translate: boolean
  gpu: boolean
  keepLoaded: boolean
  liveText: boolean
  dictation: Dictation
  /** The next script to play. */
  nextScript: number
  /** A counter for new ids. */
  seq: number
}

export const DEFAULT_CUSTOM: CustomColors = {
  background: '#120d08',
  surface: '#21180f',
  accent: '#f59e0b',
  text: '#fef3c7',
  textMuted: '#d6b98c',
}
export const DEFAULT_PILL: PillColors = { bar: '#fbbf24', note: '#38bdf8', bg: '#0f1e38' }

const idle = (): Dictation => ({ phase: 'idle', t: 0, script: 0, heard: 0, length: 0, text: '' })

export const initialState = (): DemoState => ({
  page: 'home',
  historyTab: 'dictations',
  history: SAMPLE_HISTORY.map((e) => ({ ...e })),
  lastCleared: false,
  replacements: SAMPLE_REPLACEMENTS.map((r) => ({ ...r })),
  customWords: SAMPLE_CUSTOM_WORDS,
  fillerOn: true,
  fillers: SAMPLE_FILLERS,
  theme: 'midnight',
  themeBefore: null,
  custom: { ...DEFAULT_CUSTOM },
  pill: { ...DEFAULT_PILL },
  model: 'small.en-q5_1',
  language: 'en',
  translate: false,
  gpu: true,
  keepLoaded: false,
  liveText: true,
  dictation: idle(),
  nextScript: 0,
  seq: 0,
})

/** The states the build page's feature list can ask for (`scene` on each of Scribe's features in data/builds.tsx). */
export const SCENES = ['home', 'dictate', 'live', 'models', 'history', 'notes', 'themes'] as const
export type SceneId = (typeof SCENES)[number]

export type Action =
  | { type: 'page'; page: PageId }
  | { type: 'historyTab'; tab: DemoState['historyTab'] }
  | { type: 'scene'; scene: SceneId }
  | { type: 'start' }
  | { type: 'stop' }
  | { type: 'discard' }
  | { type: 'advance'; ms: number }
  | { type: 'delete'; id: string }
  | { type: 'deleteMany'; ids: string[] }
  | { type: 'clearAll'; notes: boolean }
  | { type: 'clearLast' }
  | { type: 'addReplacement'; from: string; to: string }
  | { type: 'removeReplacement'; id: string }
  | { type: 'customWords'; text: string }
  | { type: 'filler'; on: boolean }
  | { type: 'fillers'; text: string }
  | { type: 'theme'; theme: ThemeName }
  | { type: 'custom'; patch: Partial<CustomColors> }
  | { type: 'pill'; patch: Partial<PillColors> }
  | { type: 'model'; id: string }
  | { type: 'language'; id: string }
  | { type: 'translate'; on: boolean }
  | { type: 'gpu'; on: boolean }
  | { type: 'keepLoaded'; on: boolean }

/* ---------- what the pages read ---------- */

export const newestFirst = (list: Entry[]) => [...list].sort((a, b) => b.at - a.at)
export const dictations = (s: DemoState) => newestFirst(s.history.filter((e) => !e.note))
export const notes = (s: DemoState) => newestFirst(s.history.filter((e) => e.note))
/** The Last transcript card's entry: the newest one, unless Home's Clear emptied the card. */
export const lastEntry = (s: DemoState): Entry | null => (s.lastCleared ? null : (newestFirst(s.history)[0] ?? null))

/** The words heard so far, before replacements (what the live text shows). */
export const liveWords = (d: Dictation) => (d.phase === 'recording' ? SCRIPTS[d.script].phrases.slice(0, d.heard).map((p) => p.text).join(' ') : '')

export function stats(s: DemoState) {
  const today = s.history.filter((e) => e.at >= TODAY && e.at < TODAY + 86_400_000)
  const words = today.reduce((n, e) => n + wordCount(e.text), 0)
  const seconds = today.reduce((n, e) => n + e.seconds, 0)
  const ms = today.reduce((n, e) => n + e.ms, 0)
  return {
    wordsToday: words,
    dictationsToday: today.length,
    wpm: seconds ? Math.round((words / seconds) * 60) : 0,
    transcribeMs: today.length ? Math.round(ms / today.length) : 0,
    recordingS: today.length ? Math.round((seconds / today.length) * 10) / 10 : 0,
    totalWords: EARLIER_WORDS + s.history.reduce((n, e) => n + wordCount(e.text), 0),
  }
}

/** Home's Status card. */
export function statusText(d: Dictation) {
  if (d.phase === 'recording') return 'Capturing audio'
  if (d.phase === 'transcribing') return 'Transcribing'
  return 'Ready for dictation'
}

export const customWordsCount = (s: DemoState) => s.customWords.length

/* ---------- the dictation ---------- */

function land(s: DemoState): DemoState {
  const d = s.dictation
  const raw = SCRIPTS[d.script].phrases.slice(0, d.heard).map((p) => p.text).join(' ')
  const text = applyReplacements(raw, s.replacements)
  const latest = Math.max(TODAY + 17 * 3_600_000, ...s.history.map((e) => e.at))
  const model = modelById(s.model)
  const entry: Entry = {
    id: `d${s.seq + 1}`,
    text,
    at: latest + 7 * 60_000,
    seconds: Math.round(d.length / 100) / 10,
    ms: model.ms + ((wordCount(text) * 7) % 40),
    model: model.id,
  }
  return {
    ...s,
    seq: s.seq + 1,
    history: [entry, ...s.history],
    lastCleared: false,
    dictation: { ...d, phase: 'done', t: 0, text },
  }
}

function advance(s: DemoState, ms: number): DemoState {
  let d = s.dictation
  if (d.phase === 'idle' || ms <= 0) return s
  let next = s
  let left = ms
  // A long step (a slow frame) may cross a phase or two; each takes its share.
  while (left > 0 && next.dictation.phase !== 'idle') {
    d = next.dictation
    if (d.phase === 'recording') {
      const script = SCRIPTS[d.script]
      const end = scriptEnd(script)
      const step = Math.min(left, end - d.t)
      const t = d.t + step
      const heard = script.phrases.filter((p) => p.at <= t).length
      left -= step
      next = { ...next, dictation: { ...d, t, heard } }
      if (t >= end) next = { ...next, dictation: { ...next.dictation, phase: 'transcribing', t: 0, length: t } }
      continue
    }
    const limit = d.phase === 'transcribing' ? TIMING.transcribing : d.phase === 'done' ? TIMING.confirm : TIMING.nothing
    const step = Math.min(left, limit - d.t)
    left -= step
    const t = d.t + step
    if (t < limit) {
      next = { ...next, dictation: { ...d, t } }
      continue
    }
    next = d.phase === 'transcribing' ? land({ ...next, dictation: { ...d, t } }) : { ...next, dictation: idle() }
  }
  return next
}

/* ---------- the reducer ---------- */

export function reducer(s: DemoState, a: Action): DemoState {
  switch (a.type) {
    case 'page':
      return { ...s, page: a.page }
    case 'historyTab':
      return { ...s, historyTab: a.tab }
    case 'scene':
      return sceneState(s, a.scene)
    case 'start': {
      // One at a time: Start is a Stop while a dictation runs, and waits while one finishes.
      if (s.dictation.phase === 'recording' || s.dictation.phase === 'transcribing') return s
      return {
        ...s,
        dictation: { ...idle(), phase: 'recording', script: s.nextScript },
        nextScript: (s.nextScript + 1) % SCRIPTS.length,
      }
    }
    case 'stop': {
      const d = s.dictation
      if (d.phase !== 'recording') return s
      if (d.heard === 0) return { ...s, dictation: { ...d, phase: 'nothing', t: 0, length: d.t } }
      return { ...s, dictation: { ...d, phase: 'transcribing', t: 0, length: d.t } }
    }
    case 'discard':
      return s.dictation.phase === 'recording' ? { ...s, dictation: idle() } : s
    case 'advance':
      return advance(s, a.ms)
    case 'delete':
      return { ...s, history: s.history.filter((e) => e.id !== a.id) }
    case 'deleteMany':
      return { ...s, history: s.history.filter((e) => !a.ids.includes(e.id)) }
    case 'clearAll':
      return { ...s, history: s.history.filter((e) => !!e.note !== a.notes) }
    case 'clearLast':
      return { ...s, lastCleared: true }
    case 'addReplacement': {
      const from = a.from.trim().replace(/\s+/g, ' ')
      const to = a.to.trim()
      if (!from || !to) return s
      // The same heard words again change what they are written as.
      const same = s.replacements.find((r) => r.from.toLowerCase() === from.toLowerCase())
      if (same) return { ...s, replacements: s.replacements.map((r) => (r === same ? { ...r, to } : r)) }
      return { ...s, seq: s.seq + 1, replacements: [...s.replacements, { id: `r-new-${s.seq + 1}`, from, to }] }
    }
    case 'removeReplacement':
      return { ...s, replacements: s.replacements.filter((r) => r.id !== a.id) }
    case 'customWords':
      return { ...s, customWords: a.text.slice(0, CUSTOM_WORDS_LIMIT) }
    case 'filler':
      return { ...s, fillerOn: a.on }
    case 'fillers':
      return { ...s, fillers: a.text }
    case 'theme':
      // A theme the visitor picks is theirs, also after a scene's preview.
      return { ...s, theme: a.theme, themeBefore: null }
    case 'custom':
      return { ...s, custom: { ...s.custom, ...a.patch } }
    case 'pill':
      return { ...s, pill: { ...s.pill, ...a.patch } }
    case 'model': {
      // Only a downloaded model can be picked; the others say what a download would do.
      const m = MODELS.find((x) => x.id === a.id)
      return m?.downloaded ? { ...s, model: m.id } : s
    }
    case 'language':
      return { ...s, language: a.id }
    case 'translate':
      return { ...s, translate: a.on }
    case 'gpu':
      return { ...s, gpu: a.on }
    case 'keepLoaded':
      return { ...s, keepLoaded: a.on }
  }
}

/**
 * The state for a scene, built from the starting state, not from wherever the
 * visitor had taken the demo, so a scene always looks the same; it keeps only
 * the colors the visitor picked (as Pulse's scenes keep its theme). Seven
 * themes shows Emerald and remembers the visitor's own theme, which any other
 * scene puts back.
 */
export function sceneState(from: DemoState, scene: SceneId): DemoState {
  const own = from.themeBefore ?? from.theme
  const s: DemoState = { ...initialState(), theme: own, custom: from.custom, pill: from.pill }
  switch (scene) {
    case 'home':
      return s
    case 'dictate':
      // A dictation from its start: the pill, the words, then the text lands.
      return reducer(s, { type: 'start' })
    case 'live':
      // Mid-sentence, the words so far in the pill and on Home.
      return advance(reducer(s, { type: 'start' }), SCRIPTS[0].phrases[2].at)
    case 'models':
      return { ...s, page: 'models' }
    case 'history':
      return { ...s, page: 'history' }
    case 'notes':
      return { ...s, page: 'history', historyTab: 'notes' }
    case 'themes':
      return { ...s, page: 'appearance', theme: 'emerald', themeBefore: own }
  }
}
