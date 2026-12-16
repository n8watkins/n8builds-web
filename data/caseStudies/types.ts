/**
 * A build's case study (app/preview/case-study/[slug]): one or two real problems
 * from the build, each told as why it was hard, what was tried first, what was
 * built and what it costs, with a flow diagram in the middle. A new case study
 * is a new data file in this folder and an entry in ./index.ts: words and data,
 * no new code.
 */

/** What a box at the end of a flow means: colors carry this, never decoration. */
export type FlowTone = 'good' | 'fallback' | 'neutral'

/**
 * One box of a flow. A flow is a tree read from its `start`: a step leads to
 * `next` (or nowhere, at the end), a decision to `yes` and `no`.
 */
export type FlowNode =
  | {
      id: string
      kind: 'step'
      /** A few words, shown in the box. */
      label: string
      next?: string
      /** On a step with no `next` (an end): what it means. */
      tone?: FlowTone
      /** On an end: what happens there, shown when a reader's answers reach it. */
      outcome?: string
    }
  | {
      id: string
      kind: 'decision'
      /** The question, a few words. */
      label: string
      yes: string
      no: string
      /** Which answer carries on in a straight line on a wide screen; the other turns off below. Default yes. */
      straight?: 'yes' | 'no'
    }

export interface Flow {
  id: string
  /** The diagram's name, for its figure and screen readers. */
  title: string
  /** The id of the first box. */
  start: string
  nodes: FlowNode[]
  /** What each tone used in this flow means, for the key under it. */
  legend: Partial<Record<FlowTone, string>>
}

/** A run of text. Text in `backticks` is set as code. */
export type Paragraph = string

export type CaseStudyBlock =
  | { kind: 'text'; heading?: string; paragraphs: Paragraph[] }
  | { kind: 'flow'; flow: Flow; intro?: Paragraph }
  /** Measured numbers, each with what it measures, and where they come from. */
  | { kind: 'stats'; items: { value: string; label: string }[]; note: Paragraph }
  /** A button that plays one of the live demo's scenes and brings the demo into view. */
  | { kind: 'scene'; label: string; scene: string }
  /** Where the work lives, for a developer who wants to read it. */
  | { kind: 'links'; heading: string; items: { label: string; href: string }[] }

export interface CaseStudyProblem {
  /** The section's anchor. */
  id: string
  heading: string
  blocks: CaseStudyBlock[]
}

export interface CaseStudy {
  /** The URL's last part: /preview/case-study/<slug>. */
  slug: string
  /** The build it tells about (data/builds.tsx), for its live demo and its links. */
  build: string
  /** The page's title in the tab and its heading. */
  title: string
  description: string
  intro: Paragraph[]
  /** Under the live demo: what it is and how to use it. */
  demoNote: Paragraph
  problems: CaseStudyProblem[]
  /** A last line before the links out. */
  closing: Paragraph
  source: { label: string; href: string }
}
