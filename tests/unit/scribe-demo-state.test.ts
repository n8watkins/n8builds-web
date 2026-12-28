import { existsSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { builds } from '@/data/builds'
import { DEMOS } from '@/components/builds/demos/registry'
import { MODELS, SAMPLE_HISTORY, SCRIPTS, TIMING, applyReplacements, scriptEnd } from '@/components/builds/demos/scribe/data'
import { SCENES, dictations, initialState, lastEntry, liveWords, notes, reducer, stats, type Action, type DemoState } from '@/components/builds/demos/scribe/state'
import { COACH } from '@/components/builds/demos/scribe/coach'
import { PRESETS, customPalette, luminance, paletteOf, themeVars } from '@/components/builds/demos/scribe/theme'

/** The Scribe demo's state (components/builds/demos/scribe/state.ts), as the app behaves. */
const run = (...actions: Action[]): DemoState => actions.reduce(reducer, initialState())
const play = (s: DemoState, ms: number) => reducer(s, { type: 'advance', ms })
/** Plays a dictation that is recording to its end and through transcribing, to the moment it lands. */
const land = (s: DemoState) => play(play(s, scriptEnd(SCRIPTS[s.dictation.script]) - s.dictation.t), TIMING.transcribing)

describe('the Scribe demo', () => {
  it('plays a dictation: the words arrive in pieces, then it transcribes and lands in History and on Home', () => {
    let s = run({ type: 'start' })
    expect(s.dictation.phase).toBe('recording')
    const before = dictations(s).length
    const script = SCRIPTS[s.dictation.script]
    s = play(s, script.phrases[1].at)
    expect(liveWords(s.dictation).split(' ').length).toBeGreaterThan(0)
    expect(s.dictation.heard).toBe(2)
    s = play(s, scriptEnd(script) - s.dictation.t)
    expect(s.dictation.phase).toBe('transcribing')
    s = play(s, TIMING.transcribing)
    expect(s.dictation.phase).toBe('done')
    expect(dictations(s)).toHaveLength(before + 1)
    expect(lastEntry(s)?.text).toBe(s.dictation.text)
    s = play(s, TIMING.confirm)
    expect(s.dictation.phase).toBe('idle')
  })

  it('writes the replacements into the text, as the app does', () => {
    const s = land(run({ type: 'start' }))
    expect(s.dictation.text).toContain('TypeScript')
    expect(s.dictation.text).toContain('GitHub')
    expect(s.dictation.text).not.toMatch(/type script|get hub/i)
    expect(applyReplacements('Open the Get Hub page', [{ id: 'x', from: 'get hub', to: 'GitHub' }])).toBe('Open the GitHub page')
    expect(applyReplacements('forget hubris', [{ id: 'x', from: 'get hub', to: 'GitHub' }])).toBe('forget hubris')
  })

  it('takes a new replacement into the next dictation, and the same heard words change what they write', () => {
    let s = run({ type: 'addReplacement', from: ' get  hub ', to: 'GitLab' })
    expect(s.replacements.filter((r) => r.from === 'get hub')).toHaveLength(1)
    s = land(reducer(s, { type: 'start' }))
    expect(s.dictation.text).toContain('GitLab')
    s = reducer(s, { type: 'removeReplacement', id: s.replacements[0].id })
    expect(s.replacements).toHaveLength(initialState().replacements.length - 1)
  })

  it('stops early with what was heard, says nothing heard when nothing was, and discards without saving', () => {
    const empty = run({ type: 'start' }, { type: 'stop' })
    expect(empty.dictation.phase).toBe('nothing')
    expect(dictations(play(empty, 60_000))).toHaveLength(dictations(initialState()).length)
    let s = run({ type: 'start' })
    s = play(s, SCRIPTS[s.dictation.script].phrases[0].at)
    s = reducer(s, { type: 'stop' })
    expect(s.dictation.phase).toBe('transcribing')
    s = play(s, TIMING.transcribing)
    expect(s.dictation.text).toBe(applyReplacements(SCRIPTS[0].phrases[0].text, s.replacements))
    const gone = play(reducer(run({ type: 'start' }, { type: 'advance', ms: 2000 }), { type: 'discard' }), 60_000)
    expect(gone.dictation.phase).toBe('idle')
    expect(gone.history).toHaveLength(SAMPLE_HISTORY.length)
  })

  it('plays one dictation at a time and takes turns between the scripts', () => {
    let s = run({ type: 'start' })
    expect(reducer(s, { type: 'start' })).toBe(s)
    s = play(s, 60_000)
    s = play(reducer(s, { type: 'start' }), 60_000)
    expect(dictations(s)[0].text).not.toBe(dictations(s)[1].text)
  })

  it('counts the stats from the history, and deletes, clears and clears the last transcript', () => {
    const s0 = initialState()
    const s1 = play(reducer(s0, { type: 'start' }), 60_000)
    expect(stats(s1).dictationsToday).toBe(stats(s0).dictationsToday + 1)
    expect(stats(s1).totalWords).toBeGreaterThan(stats(s0).totalWords)
    const first = dictations(s0)[0]
    expect(dictations(run({ type: 'delete', id: first.id })).some((e) => e.id === first.id)).toBe(false)
    const cleared = run({ type: 'clearAll', notes: false })
    expect(dictations(cleared)).toHaveLength(0)
    expect(notes(cleared)).toHaveLength(notes(s0).length)
    expect(lastEntry(run({ type: 'clearLast' }))).toBeNull()
    expect(lastEntry(play(run({ type: 'clearLast' }, { type: 'start' }), 60_000))).not.toBeNull()
  })

  it('picks only a downloaded model and keeps custom words within their limit', () => {
    const notThere = MODELS.find((m) => !m.downloaded)!
    expect(run({ type: 'model', id: notThere.id }).model).toBe(initialState().model)
    const there = MODELS.find((m) => m.downloaded && m.id !== initialState().model)!
    expect(run({ type: 'model', id: there.id }).model).toBe(there.id)
    expect(run({ type: 'customWords', text: 'x'.repeat(600) }).customWords).toHaveLength(450)
  })

  it('restyles from the theme: every preset, the light one, and a custom one from five colors', () => {
    for (const p of Object.values(PRESETS)) expect(themeVars(p)['--s-accent']).toMatch(/^#|rgb/)
    expect(themeVars(paletteOf('daylight', initialState().custom)).colorScheme).toBe('light')
    expect(themeVars(paletteOf('midnight', initialState().custom)).colorScheme).toBe('dark')
    const light = customPalette({ background: '#f5f5f4', surface: '#ffffff', accent: '#0e7490', text: '#1c1917', textMuted: '#57534e' })
    expect(luminance(light.bg)).toBeGreaterThan(0.5)
    expect(run({ type: 'theme', theme: 'custom' }, { type: 'custom', patch: { accent: '#ff0066' } }).custom.accent).toBe('#ff0066')
  })

  it("plays each feature's scene from the starting state, keeping only the visitor's colors", () => {
    const busy = run({ type: 'theme', theme: 'violet' }, { type: 'clearAll', notes: false }, { type: 'page', page: 'words' })
    expect(reducer(busy, { type: 'scene', scene: 'history' })).toEqual({ ...initialState(), theme: 'violet', page: 'history' })
    expect(reducer(busy, { type: 'scene', scene: 'notes' }).historyTab).toBe('notes')
    expect(reducer(busy, { type: 'scene', scene: 'dictate' }).dictation.phase).toBe('recording')
    const live = reducer(busy, { type: 'scene', scene: 'live' })
    expect(live.dictation.heard).toBe(3)
    expect(reducer(busy, { type: 'scene', scene: 'home' })).toEqual({ ...initialState(), theme: 'violet' })
    // Seven themes opens Appearance and leaves the look alone; a theme the visitor picks there stays everywhere.
    const themes = reducer(busy, { type: 'scene', scene: 'themes' })
    expect(themes).toMatchObject({ page: 'appearance', theme: 'violet' })
    expect(reducer(reducer(themes, { type: 'theme', theme: 'ocean' }), { type: 'scene', scene: 'home' }).theme).toBe('ocean')
    expect(reducer(reducer(themes, { type: 'theme', theme: 'ocean' }), { type: 'scene', scene: 'themes' }).theme).toBe('ocean')
    // Every scene a Scribe feature names is one the demo knows. Voice paste is tried on the page's sample instead.
    const scribe = builds.find((b) => b.slug === 'scribe')!
    expect(scribe.highlights?.filter((h) => h.href).map((h) => h.title)).toEqual(['Voice paste'])
    for (const h of scribe.highlights?.filter((h) => !h.href) ?? []) {
      expect(SCENES, h.title).toContain(h.scene)
      // A chosen feature stays: no Scribe scene goes back when the pointer leaves.
      expect(h.leave, h.title).toBeUndefined()
    }
  })

  it('is on the Scribe build page, registered, with a still that exists', () => {
    const scribe = builds.find((b) => b.slug === 'scribe')!
    expect(scribe.demo?.id).toBe('scribe')
    expect(DEMOS.scribe).toBeTypeOf('function')
    expect(existsSync(`public${scribe.demo!.still.src}`)).toBe(true)
    // A phone watches it: the button under it plays a scene the demo knows.
    expect(SCENES).toContain(scribe.demo!.watch!.scene)
  })

  it('sets a hands-on scene up for the visitor: the dictation waits for their Start, the pages open as in a preview', () => {
    // A preview plays the dictation; hands-on leaves it to the visitor.
    expect(run({ type: 'scene', scene: 'dictate' }).dictation.phase).toBe('recording')
    for (const scene of ['dictate', 'live'] as const) {
      const s = run({ type: 'scene', scene, hands: true })
      expect(s.dictation.phase).toBe('idle')
      expect(s.page).toBe('home')
      expect(reducer(s, { type: 'start' }).dictation.phase).toBe('recording')
    }
    expect(run({ type: 'scene', scene: 'themes', hands: true }).page).toBe('appearance')
    expect(run({ type: 'scene', scene: 'models', hands: true }).page).toBe('models')
    const notesScene = run({ type: 'scene', scene: 'notes', hands: true })
    expect([notesScene.page, notesScene.historyTab]).toEqual(['history', 'notes'])
    // Every scene has a hands-on prompt.
    for (const scene of SCENES) expect(COACH[scene].text.length).toBeGreaterThan(10)
  })

  it('keeps its sample text invented and plain: no em dash anywhere', () => {
    const text = JSON.stringify([SAMPLE_HISTORY, SCRIPTS, MODELS])
    expect(text).not.toContain('—')
  })
})
