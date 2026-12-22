import { describe, expect, it } from 'vitest'
import { EXAMPLES } from '@/app/preview/components/catalog'
import { columnFill } from '@/components/kit-parts/BlockProgress'
import { advance, BACK, dwell, SETTLE_MS, SHIP, type Answer } from '@/components/kit-parts/lightSteps'
import { describeValues, exampleHash, formatQuery, mixHash, parseHash, readValue, type Control, type ExampleMeta } from '@/lib/kit/address'
import { loadNotes, notesText, NOTES_KEY, parseNotes, saveNotes, withNote, type Note } from '@/lib/kit/notes'

const spring: Control = { kind: 'choice', key: 'spring', label: 'Spring', options: ['Standard', 'Tight', 'Loose'] }
const lift: Control = { kind: 'range', key: 'lift', label: 'Lift', min: 1, max: 8, step: 1, initial: 3, unit: 'px' }
const stagger: Control = { kind: 'range', key: 'stagger', label: 'Stagger', min: 0, max: 0.4, step: 0.05, initial: 0.1, unit: 's' }
const CATALOG: ExampleMeta[] = [
  { id: 'lit', name: 'Lit button', group: 'Components', controls: [lift] },
  { id: 'tabs', name: 'Tabs that play', group: 'Components', controls: [spring] },
  { id: 'fade', name: 'Fade up', group: 'Motion', controls: [stagger] },
  { id: 'plain', name: 'Plain', group: 'Motion', controls: [] },
]

describe('the library address', () => {
  it('reads a choice only when it is one of the options', () => {
    expect(readValue(spring, 'Loose')).toBe('Loose')
    expect(readValue(spring, 'loose')).toBe('Standard')
    expect(readValue(spring, null)).toBe('Standard')
  })

  it('snaps a number into its range and step, and treats anything else as the default', () => {
    expect(readValue(lift, '5')).toBe('5')
    expect(readValue(lift, '99')).toBe('8')
    expect(readValue(lift, '-4')).toBe('1')
    expect(readValue(lift, '4.6')).toBe('5')
    expect(readValue(lift, 'abc')).toBe('3')
    expect(readValue(lift, '')).toBe('3')
    expect(readValue(lift, '1e3')).toBe('3')
    expect(readValue(stagger, '0.17')).toBe('0.15')
    expect(readValue(stagger, '0.3')).toBe('0.3')
  })

  it('writes only what differs from the defaults, in the controls’ order', () => {
    expect(formatQuery([spring, lift], { lift: '5', spring: 'Loose' })).toBe('spring=Loose&lift=5')
    expect(formatQuery([spring, lift], { spring: 'Standard', lift: '3' })).toBe('')
    expect(exampleHash(CATALOG[1], { spring: 'Tight' })).toBe('#tabs?spring=Tight')
    expect(exampleHash(CATALOG[1])).toBe('#tabs')
  })

  it('parses an example and its settings, and falls back to the first example', () => {
    expect(parseHash('#tabs?spring=Loose', CATALOG)).toEqual({ view: 'example', id: 'tabs', values: { spring: 'Loose' } })
    expect(parseHash('#lit?lift=abc&junk=1', CATALOG)).toEqual({ view: 'example', id: 'lit', values: { lift: '3' } })
    expect(parseHash('', CATALOG)).toEqual({ view: 'example', id: 'lit', values: { lift: '3' } })
    // An unknown example does not lend its settings to the fallback.
    expect(parseHash('#gone?lift=6', CATALOG)).toEqual({ view: 'example', id: 'lit', values: { lift: '3' } })
    expect(parseHash('#%E2%9C%93', CATALOG).view).toBe('example')
  })

  it('round-trips a mix, dropping unknown and repeated examples', () => {
    const hash = mixHash(
      [
        { id: 'tabs', values: { spring: 'Loose' } },
        { id: 'lit', values: { lift: '3' } },
      ],
      CATALOG,
    )
    expect(hash).toBe('#mix?tabs=spring%3DLoose&lit=')
    expect(parseHash(hash, CATALOG)).toEqual({
      view: 'mix',
      items: [
        { id: 'tabs', values: { spring: 'Loose' } },
        { id: 'lit', values: { lift: '3' } },
      ],
    })
    expect(parseHash('#mix?nope=x&tabs=spring%3DBad&tabs=spring%3DTight', CATALOG)).toEqual({ view: 'mix', items: [{ id: 'tabs', values: { spring: 'Standard' } }] })
    expect(parseHash('#mix', CATALOG)).toEqual({ view: 'mix', items: [] })
  })

  it('says the settings in words', () => {
    expect(describeValues(CATALOG[0], { lift: '6' })).toBe('Lift: 6 px')
    expect(describeValues(CATALOG[1], {})).toBe('Spring: Standard')
  })
})

describe("the site's catalog", () => {
  it('has unique ids, real defaults and a code file for each example', () => {
    expect(new Set(EXAMPLES.map((e) => e.id)).size).toBe(EXAMPLES.length)
    for (const e of EXAMPLES) {
      expect(e.id).not.toBe('mix')
      expect(e.code({})).toMatch(/^(components|app)\/.+\.tsx$/)
      for (const c of e.controls) {
        if (c.kind === 'choice') expect(new Set(c.options).size).toBe(c.options.length)
        else expect(readValue(c, String(c.initial))).toBe(String(c.initial))
      }
    }
  })
})

describe('the light while something is sent', () => {
  /** Every spot it visits from `from`, until it settles or `max` steps. */
  const walk = (from: number, answer: Answer, max = 20) => {
    const seen = [from]
    let now = { spot: from, settled: false }
    while (!now.settled && seen.length <= max) {
      now = advance(now.spot, answer)
      seen.push(now.spot)
    }
    return { seen, settled: now.settled }
  }

  it('goes round for as long as the wait takes, and never settles by itself', () => {
    const { seen, settled } = walk(0, 'waiting', 12)
    expect(seen).toEqual([0, 1, 2, 3, 4, 5, 0, 1, 2, 3, 4, 5, 0])
    expect(settled).toBe(false)
  })

  it('runs on to ship and settles there once the answer is in, from wherever it is', () => {
    for (const answer of ['sent', 'failed'] as const)
      for (let from = 0; from <= BACK; from++) {
        const { seen, settled } = walk(from, answer)
        expect(settled).toBe(true)
        expect(seen.at(-1)).toBe(SHIP)
        expect(seen).not.toContain(from === BACK ? 0 : BACK)
      }
  })

  it('settles within a second, however early the answer came', () => {
    expect(SETTLE_MS).toBeLessThan(1000)
    for (let spot = 0; spot <= BACK; spot++) expect(dwell(spot, 'sent')).toBeLessThan(dwell(spot, 'waiting'))
  })
})

describe('the progress blocks', () => {
  const total = (n: number) => columnFill(n).reduce((a, b) => a + b, 0)
  it('lights one block per percent, a column at a time', () => {
    expect(columnFill(7).slice(0, 3)).toEqual([5, 2, 0])
    expect([0, 1, 42, 99, 100].map(total)).toEqual([0, 1, 42, 99, 100])
  })
  it('never rounds up to done, and holds to its ends', () => {
    expect([99.9, 140, -3, Number.NaN].map(total)).toEqual([99, 100, 0, 0])
  })
})

/** A localStorage stand-in. */
const memory = () => {
  const data = new Map<string, string>()
  return { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v), data }
}

describe('the library notes', () => {
  const note = (n: Partial<Note>): Note => ({ vote: '', body: '', values: {}, ...n })

  it('keeps a note with a vote or words, and drops it once both are empty', () => {
    let notes = withNote(new Map(), 'tabs', note({ vote: 'Keep', values: { spring: 'Loose' } }))
    expect(notes.get('tabs')?.vote).toBe('Keep')
    notes = withNote(notes, 'tabs', note({ body: '   ' }))
    expect(notes.has('tabs')).toBe(false)
  })

  it('saves and loads, keeping only well-formed notes for examples that exist', () => {
    const store = memory()
    const notes = withNote(new Map(), 'tabs', note({ vote: 'Refine', body: 'less bounce', values: { spring: 'Loose' } }))
    expect(saveNotes(() => store, notes)).toBe(true)
    expect(loadNotes(() => store, CATALOG)).toEqual({ notes, persistent: true })

    store.setItem(NOTES_KEY, JSON.stringify({ tabs: { vote: 'Maybe', body: 'hi', values: { spring: 'Bad' } }, gone: { vote: 'Keep', body: '' }, lit: 'x', fade: { vote: '', body: '' } }))
    expect([...parseNotes(store.getItem(NOTES_KEY), CATALOG)]).toEqual([['tabs', { vote: '', body: 'hi', values: { spring: 'Standard' } }]])
    expect(parseNotes('{not json', CATALOG).size).toBe(0)
    expect(parseNotes('[1,2]', CATALOG).size).toBe(0)
  })

  it('reports when this browser will not keep them', () => {
    const blocked = () => {
      throw new DOMException('blocked', 'SecurityError')
    }
    expect(loadNotes(blocked, CATALOG)).toEqual({ notes: new Map(), persistent: false })
    expect(saveNotes(blocked, new Map())).toBe(false)
    const full = { getItem: () => null, setItem: () => { throw new Error('QuotaExceededError') } }
    expect(saveNotes(() => full, new Map())).toBe(false)
  })

  it('copies as text that says what the votes mean, with each example’s settings and link', () => {
    let notes = withNote(new Map(), 'tabs', note({ vote: 'Drop', body: 'too much\nbounce', values: { spring: 'Loose' } }))
    notes = withNote(notes, 'plain', note({ body: 'fine' }))
    const text = notesText(notes, CATALOG, 'https://n8builds.dev/preview/components')
    expect(text).toBe(
      [
        'My notes on the component library (https://n8builds.dev/preview/components)',
        'Keep = use it as it is. Refine = keep it, but change what the note says. Drop = leave it out.',
        '',
        '1. Tabs that play: Drop',
        '   Settings: Spring: Loose',
        '   Note: too much / bounce',
        '   Link: https://n8builds.dev/preview/components#tabs?spring=Loose',
        '',
        '2. Plain: No vote',
        '   Note: fine',
        '   Link: https://n8builds.dev/preview/components#plain',
      ].join('\n'),
    )
    expect(text).not.toContain('—')
    expect(notesText(new Map(), CATALOG, 'x')).toContain('No notes yet.')
  })
})
