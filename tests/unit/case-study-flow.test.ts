import { describe, expect, it } from 'vitest'
import { caseStudies, getCaseStudy } from '@/data/caseStudies'
import { getBuild } from '@/data/builds'
import type { Flow } from '@/data/caseStudies/types'
import { choose, edgeGeometry, layoutFlow, toneOf, tracePath, validateFlow } from '@/components/case-study/flowLayout'

/**
 * The case studies' flow diagrams (components/case-study/FlowDiagram.tsx):
 * a flow is data, a tree laid out left to right by column and row on a wide
 * screen and as an indented outline on a phone; a reader's answers light one
 * path and dim the others.
 */

const flow: Flow = {
  id: 'test',
  title: 'Test flow',
  start: 'a',
  nodes: [
    { id: 'a', kind: 'step', label: 'Start', next: 'q1' },
    { id: 'q1', kind: 'decision', label: 'First?', yes: 'ok', no: 'q2' },
    { id: 'ok', kind: 'step', label: 'Done', tone: 'good', outcome: 'It worked.' },
    { id: 'q2', kind: 'decision', label: 'Second?', yes: 'fb', no: 'wait', straight: 'no' },
    { id: 'wait', kind: 'step', label: 'Wait', outcome: 'Keeps going.' },
    { id: 'fb', kind: 'step', label: 'Fallback', tone: 'fallback', outcome: 'A cost.' },
  ],
  legend: { good: 'Good', fallback: 'Fallback' },
}

const flows = caseStudies.flatMap((study) =>
  study.problems.flatMap((problem) => problem.blocks.flatMap((block) => (block.kind === 'flow' ? [block.flow] : []))),
)

describe('validateFlow', () => {
  it('accepts a well-formed tree', () => {
    expect(validateFlow(flow)).toEqual([])
  })

  it('names each problem', () => {
    const broken: Flow = {
      ...flow,
      nodes: [
        { id: 'a', kind: 'step', label: 'Start', next: 'q1' },
        { id: 'q1', kind: 'decision', label: 'First?', yes: 'ok', no: 'ghost' },
        { id: 'ok', kind: 'step', label: 'Done' },
        { id: 'lost', kind: 'step', label: 'Nobody', outcome: 'x' },
        { id: 'lost', kind: 'step', label: 'Twice', outcome: 'x' },
      ],
    }
    const problems = validateFlow(broken).join('\n')
    expect(problems).toContain('duplicate id "lost"')
    expect(problems).toContain('"q1" leads to missing "ghost"')
    expect(problems).toContain('end "ok" has no outcome')
    expect(problems).toContain('"lost" can\'t be reached')
  })

  it('refuses a box reached twice (a flow is a tree) and a missing start', () => {
    const merged: Flow = {
      ...flow,
      nodes: [
        { id: 'a', kind: 'step', label: 'Start', next: 'q1' },
        { id: 'q1', kind: 'decision', label: 'First?', yes: 'ok', no: 'b' },
        { id: 'b', kind: 'step', label: 'B', next: 'ok' },
        { id: 'ok', kind: 'step', label: 'Done', outcome: 'x' },
      ],
    }
    expect(validateFlow(merged).join()).toContain('"ok" is reached from 2 boxes')
    expect(validateFlow({ ...flow, start: 'nope' })).toEqual(['start "nope" is not a box'])
    expect(() => layoutFlow(merged)).toThrow(/a flow is a tree/)
  })
})

describe('layoutFlow', () => {
  const layout = layoutFlow(flow)
  const at = (id: string) => layout.nodes.find((n) => n.node.id === id)!

  it('puts each box one column after the box it comes from', () => {
    expect([at('a').rank, at('q1').rank, at('ok').rank, at('q2').rank, at('wait').rank, at('fb').rank]).toEqual([0, 1, 2, 2, 3, 3])
    expect(layout.ranks).toBe(4)
  })

  it('keeps the straight answer in its row and turns the other into a new row below', () => {
    expect(at('ok').lane).toBe(at('q1').lane)
    expect(at('q2').lane).toBe(1)
    // q2 goes straight on "no".
    expect(at('wait').lane).toBe(at('q2').lane)
    expect(at('fb').lane).toBe(2)
    expect(layout.lanes).toBe(3)
  })

  it('never puts two boxes in one cell', () => {
    const cells = layout.nodes.map((n) => `${n.rank},${n.lane}`)
    expect(new Set(cells).size).toBe(cells.length)
  })

  it('reads yes before no, each branch one step deeper', () => {
    expect(layout.nodes.map((n) => n.node.id)).toEqual(['a', 'q1', 'ok', 'q2', 'fb', 'wait'])
    expect(layout.nodes.map((n) => n.depth)).toEqual([0, 0, 1, 1, 2, 2])
    expect(at('fb').answer).toBe('yes')
    expect(at('a').parent).toBeUndefined()
  })

  it('runs a decision’s outline line down past its yes branch to its no branch', () => {
    // q1 (depth 0): its line passes "ok" (its yes branch) to reach q2.
    expect(at('ok').rails).toEqual([{ level: 0, decision: 'q1' }])
    expect(at('q2').rails).toEqual([])
    // q2 (depth 1): its line passes "fb" (yes) to reach "wait" (no).
    expect(at('fb').rails).toEqual([{ level: 1, decision: 'q2' }])
    expect(at('wait').rails).toEqual([])
  })

  it('has one line into every box but the first, labeled with its answer after a decision', () => {
    expect(layout.edges).toHaveLength(flow.nodes.length - 1)
    expect(layout.edges.find((e) => e.to === 'q2')).toEqual({ from: 'q1', to: 'q2', answer: 'no' })
    expect(layout.edges.find((e) => e.to === 'q1')).toEqual({ from: 'a', to: 'q1', answer: undefined })
  })

  it('draws a line straight across in one row, and turns down in the gap between columns otherwise', () => {
    const across = edgeGeometry(layout, { from: 'a', to: 'q1' })
    expect(across.d).toBe('M 12.5 16.666666666666668 H 37.5')
    expect(across.label.along).toBe('across')
    const down = edgeGeometry(layout, { from: 'q1', to: 'q2', answer: 'no' })
    expect(down.d).toBe('M 37.5 16.666666666666668 H 50 V 50 H 62.5')
    expect(down.label).toEqual({ x: 50, y: (16.666666666666668 + 50) / 2, along: 'down' })
  })
})

describe('tracePath and choose', () => {
  it('lights nothing before the reader answers', () => {
    const path = tracePath(flow, {})
    expect(path.lit.size).toBe(0)
    expect(path.dimmed.size).toBe(0)
  })

  it('follows a yes to its end and dims the branch not taken', () => {
    const path = tracePath(flow, { q1: 'yes' })
    expect([...path.lit]).toEqual(['a', 'q1', 'ok'])
    expect([...path.litEdges]).toEqual(['a>q1', 'q1>ok'])
    expect([...path.dimmed].sort()).toEqual(['fb', 'q2', 'wait'])
    expect(path.end?.id).toBe('ok')
  })

  it('stops at a question still waiting for an answer', () => {
    const path = tracePath(flow, { q1: 'no' })
    expect([...path.lit]).toEqual(['a', 'q1', 'q2'])
    expect(path.waiting?.id).toBe('q2')
    expect(path.end).toBeUndefined()
  })

  it('answering a later question also answers the ones on the way to it', () => {
    const choices = choose(flow, {}, 'q2', 'yes')
    expect(choices).toEqual({ q2: 'yes', q1: 'no' })
    expect(tracePath(flow, choices).end?.id).toBe('fb')
  })

  it('keeps later answers that stay on the path, and drops ones that leave it', () => {
    const deep = choose(flow, {}, 'q2', 'no')
    expect(choose(flow, deep, 'q1', 'no')).toEqual({ q1: 'no', q2: 'no' })
    expect(choose(flow, deep, 'q1', 'yes')).toEqual({ q1: 'yes' })
  })

  it('gives an end a tone, neutral by default, and nothing else one', () => {
    expect(toneOf(flow.nodes[2])).toBe('good')
    expect(toneOf(flow.nodes[4])).toBe('neutral')
    expect(toneOf(flow.nodes[0])).toBeUndefined()
    expect(toneOf(flow.nodes[1])).toBeUndefined()
  })
})

describe('the case studies', () => {
  it('each has a build with a live demo, and one or two problems', () => {
    for (const study of caseStudies) {
      expect(getBuild(study.build)?.demo, study.slug).toBeTruthy()
      expect(study.problems.length).toBeGreaterThanOrEqual(1)
      expect(study.problems.length).toBeLessThanOrEqual(2)
    }
    expect(getCaseStudy('scribe')?.build).toBe('scribe')
  })

  it('every flow is a well-formed tree whose colors each have a key', () => {
    expect(flows.length).toBeGreaterThan(0)
    for (const f of flows) {
      expect(validateFlow(f), f.id).toEqual([])
      for (const node of f.nodes) {
        const tone = toneOf(node)
        if (tone && tone !== 'neutral') expect(f.legend[tone], `${f.id}: ${node.id}`).toBeTruthy()
      }
      // Readable boxes: a few words each.
      for (const node of f.nodes) expect(node.label.length, node.id).toBeLessThanOrEqual(40)
      // Room for the wide drawing: at most five columns.
      expect(layoutFlow(f).ranks).toBeLessThanOrEqual(5)
    }
  })

  it('uses no em dash, and a scene the demo knows', () => {
    const text = JSON.stringify(caseStudies)
    expect(text).not.toContain('—')
    const scenes = caseStudies.flatMap((s) => s.problems.flatMap((p) => p.blocks.flatMap((b) => (b.kind === 'scene' ? [b.scene] : []))))
    const known = (getBuild('scribe')?.highlights ?? []).map((h) => h.scene)
    for (const scene of scenes) expect(known).toContain(scene)
  })
})
