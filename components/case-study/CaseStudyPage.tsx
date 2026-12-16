import Link from 'next/link'
import { Fragment, type ReactNode } from 'react'
import { FiArrowLeft, FiArrowUpRight, FiDownload, FiGithub } from 'react-icons/fi'
import Navbar from '@/components/layout/Navbar'
import AppDemoFrame from '@/components/builds/demos/AppDemoFrame'
import { DemoSceneProvider } from '@/components/builds/demos/scene'
import FadeIn from '@/components/ui/FadeIn'
import { getBuild } from '@/data/builds'
import type { CaseStudy, CaseStudyBlock, Paragraph } from '@/data/caseStudies/types'
import FlowDiagram from './FlowDiagram'
import SceneButton from './SceneButton'

/**
 * A build's case study (owner, 2026-12-16: "a true case study ... this level of
 * thought"): what the build is in a line or two, its live demo to play with, then
 * one or two real problems, each with why it was hard, what was tried first, what
 * was built (with a flow diagram) and what it costs. All of it comes from the
 * study's data file (data/caseStudies/); this template never branches on the build.
 */
export default function CaseStudyPage({ study }: { study: CaseStudy }) {
  const build = getBuild(study.build)
  const demo = build?.demo
  const name = build?.name ?? study.title

  return (
    <>
      <Navbar />
      <main id="main-content" tabIndex={-1} className="relative min-h-screen bg-darkBlue text-slate-100 focus:outline-none">
        <DemoSceneProvider>
          <article className="mx-auto max-w-5xl px-5 pt-24 pb-14 sm:px-8 md:pt-28" data-case-study={study.slug}>
            <Link
              href={`/builds/${study.build}`}
              className="-my-2.5 inline-flex items-center gap-2 py-2.5 text-sm font-semibold text-slate-400 transition-colors hover:text-cyan-300"
            >
              <FiArrowLeft className="h-4 w-4" aria-hidden />
              {name}
            </Link>

            <FadeIn>
              <header className="mt-6 max-w-3xl md:mt-8">
                <h1 data-case-study-title="" className="text-4xl font-bold tracking-tight text-balance md:text-5xl">
                  <TitleText title={study.title} />
                </h1>
                <div className="mt-5 space-y-4 text-[1.0625rem] leading-relaxed md:text-lg text-slate-300">
                  {study.intro.map((p) => (
                    <p key={p}>
                      <Inline text={p} />
                    </p>
                  ))}
                </div>
              </header>
            </FadeIn>

            {demo && (
              <FadeIn delay={0.12} className="mt-10 max-w-[50rem]" data-case-demo="">
                <AppDemoFrame id={demo.id} name={name} width={demo.width} height={demo.height} still={demo.still} watch={demo.watch} />
                <p className="mt-3 text-sm leading-relaxed text-slate-400">
                  <Inline text={study.demoNote} />
                </p>
              </FadeIn>
            )}

            {study.problems.map((problem, i) => (
              <section key={problem.id} id={problem.id} aria-labelledby={`${problem.id}-heading`} className="mt-16 scroll-mt-24 md:mt-20">
                <p className="font-mono text-xs font-semibold tracking-[0.16em] text-cyan-300/90 uppercase" aria-hidden>
                  Problem {i + 1} of {study.problems.length}
                </p>
                <h2 id={`${problem.id}-heading`} className="mt-2 max-w-3xl text-2xl font-bold tracking-tight text-balance text-slate-50 md:text-[2rem]">
                  {problem.heading}
                </h2>
                {problem.blocks.map((block, j) => (
                  <Fragment key={j}>{renderBlock(block)}</Fragment>
                ))}
              </section>
            ))}

            <footer className="mt-16 border-t border-white/8 pt-8 md:mt-20">
              <p className="max-w-2xl text-lg leading-relaxed text-slate-300">
                <Inline text={study.closing} />
              </p>
              <div className="mt-5 flex flex-wrap items-center gap-3">
                {build?.tryIt?.download && (
                  <Link
                    href={build.tryIt.href}
                    className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-linear-to-r from-blue-600 to-cyan-500 px-5 text-sm font-semibold text-white transition-all duration-200 hover:scale-[1.02] hover:from-blue-500 hover:to-cyan-400 motion-reduce:hover:scale-100"
                  >
                    <FiDownload className="h-4 w-4" aria-hidden />
                    {build.tryIt.label}
                  </Link>
                )}
                <Link
                  href={`/builds/${study.build}`}
                  className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/12 px-5 text-sm font-semibold text-slate-200 transition-colors hover:border-cyan-300/50 hover:text-cyan-200"
                >
                  {name}’s page
                </Link>
                <a
                  href={study.source.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/12 px-5 text-sm font-semibold text-slate-200 transition-colors hover:border-cyan-300/50 hover:text-cyan-200"
                >
                  <FiGithub className="h-4 w-4" aria-hidden />
                  {study.source.label}
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              </div>
            </footer>
          </article>
        </DemoSceneProvider>
      </main>
    </>
  )
}

function renderBlock(block: CaseStudyBlock): ReactNode {
  switch (block.kind) {
    case 'text':
      return (
        <div className="mt-8 max-w-2xl">
          {block.heading && <h3 className="text-lg font-bold text-slate-100">{block.heading}</h3>}
          <div className={`space-y-4 leading-relaxed text-slate-300 md:text-[1.0625rem] ${block.heading ? 'mt-2' : ''}`}>
            {block.paragraphs.map((p) => (
              <p key={p}>
                <Inline text={p} />
              </p>
            ))}
          </div>
        </div>
      )
    case 'flow':
      return (
        <div className="mt-10" data-case-flow={block.flow.id}>
          {block.intro && (
            <p className="max-w-2xl leading-relaxed text-slate-300 md:text-[1.0625rem]">
              <Inline text={block.intro} />
            </p>
          )}
          <div className="mt-4 rounded-2xl border border-white/8 bg-white/[0.02] p-4 sm:p-6">
            <FlowDiagram flow={block.flow} />
          </div>
        </div>
      )
    case 'stats':
      return (
        <div className="mt-10 max-w-3xl" data-case-stats="">
          <dl className="grid gap-3 sm:grid-cols-3">
            {block.items.map((item) => (
              <div key={item.label} className="rounded-2xl border border-white/8 bg-white/3 px-4 py-3.5">
                <dt className="sr-only">{item.label}</dt>
                <dd className="text-2xl font-bold tracking-tight text-slate-50 tabular-nums">{item.value}</dd>
                <dd aria-hidden className="mt-1 text-sm leading-snug text-slate-400">
                  {item.label}
                </dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-400">
            <Inline text={block.note} />
          </p>
        </div>
      )
    case 'scene':
      return (
        <div className="mt-6">
          <SceneButton label={block.label} scene={block.scene} />
        </div>
      )
    case 'links':
      return (
        <nav className="mt-8 max-w-2xl" aria-label={block.heading}>
          <h3 className="text-xs font-bold tracking-widest text-slate-400 uppercase">{block.heading}</h3>
          <ul className="mt-2 space-y-1">
            {block.items.map((item) => (
              <li key={item.href}>
                <a
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="-my-1 inline-flex items-start gap-1.5 py-1.5 text-sm leading-snug text-cyan-300 underline decoration-cyan-300/30 underline-offset-4 hover:text-cyan-200"
                >
                  {item.label}
                  <FiArrowUpRight className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              </li>
            ))}
          </ul>
        </nav>
      )
  }
}

/** The title with the build's name before the colon in the site's gradient. */
function TitleText({ title }: { title: string }) {
  const at = title.indexOf(':')
  if (at < 0) return <>{title}</>
  return (
    <>
      <span className="bg-linear-to-r from-cyan-400 to-blue-500 bg-clip-text text-transparent">{title.slice(0, at)}</span>
      {title.slice(at)}
    </>
  )
}

/** A paragraph's text, with `backticked` runs set as code. */
function Inline({ text }: { text: Paragraph }) {
  return (
    <>
      {text.split(/(`[^`]+`)/).map((part, i) =>
        part.startsWith('`') && part.endsWith('`') ? (
          <code key={i} className="rounded-md bg-white/6 px-1.5 py-0.5 font-mono text-[0.875em] text-cyan-100">
            {part.slice(1, -1)}
          </code>
        ) : (
          <Fragment key={i}>{part}</Fragment>
        ),
      )}
    </>
  )
}
