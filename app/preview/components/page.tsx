import type { Metadata } from 'next'
import Navbar from '@/components/layout/Navbar'
import FlowDiagram from '@/components/case-study/FlowDiagram'
import { BuiltToolCard } from '@/components/sections/LoadoutDevTools'
import { scribe } from '@/data/caseStudies/scribe'
import { toolsIBuilt } from '@/data/loadout'
import '@/components/wire/wire.css'
import { TOOLS } from './catalog'
import ComponentsLibrary from './examples'

// The site's own components as a library, delivered the way Manaburn's is (owner, 2026-12-20: "the
// /preview components has decent components but i think we need to have it delivered in a similar
// way"; "my own kit in Manaburn's shape"). Every stage imports the component the site uses, never a copy.
// Unlisted: no link leads here and search engines are told to skip it.
export const metadata: Metadata = {
  title: 'Components | n8builds',
  robots: { index: false, follow: false },
}

export const revalidate = 21600

const CODE = 'https://github.com/n8watkins/n8builds-web/blob/main/'

/** Pieces rendered here on the server for the stages: each tool's card, and the Scribe case study's flows. */
function slots() {
  const out: Record<string, React.ReactNode> = {}
  for (const id of TOOLS) {
    const tool = toolsIBuilt.find((t) => t.id === id)
    if (tool) out[`tool:${id}`] = <BuiltToolCard tool={tool} heading="h3" />
  }
  for (const problem of scribe.problems) {
    for (const block of problem.blocks) if (block.kind === 'flow') out[`flow:${block.flow.id}`] = <FlowDiagram flow={block.flow} />
  }
  return out
}

export default function ComponentsPreview() {
  return (
    <div data-wires="">
      <Navbar />
      <main
        id="main-content"
        tabIndex={-1}
        className="relative min-h-screen w-full bg-linear-to-b from-darkBlue via-[#06101f] to-darkBlue text-slate-300 focus:outline-none"
      >
        <div className="relative z-10 mx-auto max-w-site px-5 pt-22 pb-24 sm:px-8 lg:pt-28">
          <ComponentsLibrary slots={slots()} codeBase={CODE} />
        </div>
      </main>
    </div>
  )
}
