import type { Metadata } from 'next'
import { FiArrowUpRight, FiFileText } from 'react-icons/fi'
import Navbar from '@/components/layout/Navbar'
import CopyMenu from '@/components/agents/CopyMenu'
import PromptCopy from '@/components/agents/PromptCopy'
import FadeIn from '@/components/ui/FadeIn'
import { ownToolIcon, toolsIBuilt } from '@/data/loadout'
import { GUIDES, guidePath, guidePrompt } from '@/lib/agents/guides'
import { askPrompt } from '@/lib/agents/open-in'
import { absoluteUrl, pageMetadata } from '@/lib/seo'

// Not linked from the navbar, the homepage or the footer, and kept out of
// search, until the owner has seen it (2026-12-16). The guides and /llms.txt
// it points to are public.
export const metadata: Metadata = {
  ...pageMetadata({
    title: 'Set up my tools with your coding agent | n8builds',
    description:
      'Prompts to paste into Claude Code, Codex or another coding agent, so it sets up pass-env, devguard or release-kit from a guide written for agents.',
    path: '/agents',
  }),
  robots: { index: false, follow: true },
}

const textLink =
  'inline-flex min-h-11 items-center gap-1.5 font-semibold text-cyan-300 underline decoration-cyan-300/30 underline-offset-4 transition-colors hover:text-cyan-200 hover:decoration-cyan-200/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 [&_svg]:h-4 [&_svg]:w-4'

export default function AgentsPage() {
  return (
    <>
      <Navbar />
      <main
        id="main-content"
        tabIndex={-1}
        className="relative min-h-screen w-full bg-linear-to-b from-darkBlue via-[#06101f] to-darkBlue text-slate-300 focus:outline-none"
      >
        <div className="relative z-10 mx-auto max-w-3xl px-5 pt-28 pb-24 sm:px-8 md:pt-36">
          <FadeIn>
            <p className="font-mono text-[0.7rem] font-bold uppercase tracking-[0.22em] text-cyan-400">For coding agents</p>
            <h1 className="mt-3 text-4xl font-extrabold tracking-tight text-balance text-slate-50 sm:text-5xl">
              Set up my tools with your coding agent
            </h1>
            <p className="mt-5 max-w-[640px] leading-relaxed text-pretty text-muted-blue sm:text-lg">
              Each of my open-source dev tools has a short guide written for coding agents: what it is for, how to install it,
              how to check that it worked, and the rules the agent has to follow. Copy a prompt into Claude Code, Codex or
              whichever agent you use, and it reads the guide and sets the tool up with you.
            </p>
          </FadeIn>

          <ul className="mt-12 space-y-6" aria-label="Tools">
            {GUIDES.map((guide, i) => {
              const tool = toolsIBuilt.find((t) => t.id === guide.slug)
              const md = absoluteUrl(guidePath(guide.slug))
              return (
                <FadeIn as="li" key={guide.slug} delay={0.05 * (i + 1)}>
                  <section
                    id={guide.slug}
                    aria-labelledby={`${guide.slug}-title`}
                    className="scroll-mt-24 rounded-2xl border border-white/8 bg-white/[0.02] p-4 transition-colors duration-200 target:border-cyan-300/40 sm:p-6"
                  >
                    <div className="flex items-start gap-3.5">
                      <span
                        aria-hidden="true"
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-[#081427] p-2.5 text-cyan-300 [&_svg]:h-full [&_svg]:w-full"
                      >
                        {ownToolIcon(guide.slug)}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-3">
                          <h2 id={`${guide.slug}-title`} className="font-mono text-lg font-bold text-slate-50">
                            {guide.name}
                          </h2>
                          {/* The repo sits by the name, so the actions below fit one row on a phone. */}
                          <a
                            href={guide.repo}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="-my-3 inline-flex shrink-0 items-center gap-1 py-3 text-sm font-semibold text-slate-400 transition-colors hover:text-cyan-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 [&_svg]:h-3.5 [&_svg]:w-3.5"
                          >
                            GitHub
                            <FiArrowUpRight aria-hidden="true" />
                            <span className="sr-only"> repository of {guide.name} (opens in a new tab)</span>
                          </a>
                        </div>
                        <p className="mt-0.5 text-sm leading-snug text-pretty text-muted-blue sm:text-[0.95rem]">
                          {tool?.pitch ?? guide.summary}
                        </p>
                        {tool?.credit && (
                          <p className="mt-1.5 text-[0.8rem] leading-snug text-pretty text-slate-400" data-credit="">
                            Created by{' '}
                            <a href={tool.credit.author.href} target="_blank" rel="noopener noreferrer" className="text-slate-300 underline decoration-white/20 underline-offset-4 hover:text-cyan-200">
                              {tool.credit.author.name}
                              <span className="sr-only"> (opens in a new tab)</span>
                            </a>
                            {tool.credit.org && (
                              <>
                                {' '}at{' '}
                                <a href={tool.credit.org.href} target="_blank" rel="noopener noreferrer" className="text-slate-300 underline decoration-white/20 underline-offset-4 hover:text-cyan-200">
                                  {tool.credit.org.name}
                                  <span className="sr-only"> (opens in a new tab)</span>
                                </a>
                              </>
                            )}
                            ; {tool.credit.note}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="mt-4">
                      <PromptCopy id={`${guide.slug}-prompt`} prompt={guidePrompt(guide)} />
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1">
                      <CopyMenu
                        name={`${guide.name} guide`}
                        pageUrl={md}
                        markdownUrl={guidePath(guide.slug)}
                        prompt={askPrompt(md, `help me set up ${guide.name}.`)}
                      />
                      <a href={guidePath(guide.slug)} target="_blank" rel="noopener noreferrer" className={textLink}>
                        <FiFileText aria-hidden="true" />
                        View the guide
                        <span className="sr-only"> for {guide.name} (opens in a new tab)</span>
                      </a>
                    </div>
                  </section>
                </FadeIn>
              )
            })}
          </ul>

          <p className="mt-10 text-sm leading-relaxed text-pretty text-slate-400">
            Pointing an agent at the whole site? It can start from{' '}
            <a href="/llms.txt" className="font-mono text-cyan-300 underline decoration-cyan-300/30 underline-offset-4 hover:text-cyan-200">
              llms.txt
            </a>
            , a plain-text map with a Markdown copy of every build page.
          </p>
        </div>
      </main>
    </>
  )
}
