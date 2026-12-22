import type { Build } from '@/data/builds'
import { absoluteUrl } from '@/lib/seo'

/**
 * A build page as plain Markdown, served at /builds/<slug>.md
 * (app/builds/[slug]/markdown/route.ts, through a rewrite in next.config.mjs).
 *
 * Generated from the build's entry in data/builds.tsx, the same data as its
 * page, so it changes when the page does. Pure, for the unit tests.
 */

export const buildPath = (slug: string) => `/builds/${slug}`
export const buildMarkdownPath = (slug: string) => `/builds/${slug}.md`

/** A site path made absolute; an outside link is kept as it is. */
const href = (h: string) => (h.startsWith('/') ? absoluteUrl(h) : h)

const list = (items: string[]) => items.map((i) => `- ${i}`).join('\n')

export interface BuildMarkdownExtra {
  /** Pages under the build's own (n8games' games): a name, a path and a line each. */
  subpages?: { name: string; path: string; line: string }[]
}

export function buildMarkdown(build: Build, extra: BuildMarkdownExtra = {}): string {
  const parts: string[] = [`# ${build.name}`, `> ${build.tagline}`]

  const facts = [build.category, build.status === 'in the lab' ? 'In the lab' : undefined, build.tags.join(', ')].filter(Boolean)
  parts.push(facts.join(' · '))

  const links: string[] = [`Page: ${absoluteUrl(buildPath(build.slug))}`]
  if (build.tryIt) links.push(`${build.tryIt.label}: ${href(build.tryIt.href)}`)
  for (const action of build.moreActions ?? []) links.push(`${action.label}: ${href(action.href)}`)
  if (build.liveSite && build.liveSite !== build.tryIt?.href) {
    links.push(`${build.liveSiteIsLanding ? 'Landing page' : 'Live site'}: ${build.liveSite}`)
  }
  if (build.github) links.push(`Source: ${build.github}`)
  parts.push(list(links))

  if (build.problem) parts.push('## The problem', build.problem)
  parts.push(build.problem ? '## What it does' : '## About', build.solution)

  if (build.highlights?.length) {
    parts.push('## Features', list(build.highlights.map((h) => (h.detail ? `**${h.title}**: ${h.detail}` : `**${h.title}**`))))
  }

  if (build.availableOn) {
    const a = build.availableOn
    const rows = (
      [
        ['Windows', a.windows],
        ['macOS', a.mac],
        ['Linux', a.linux],
      ] as const
    ).map(([os, s]) => `${os}: ${s.short}`)
    parts.push('## Available on', list(rows) + (a.note ? `\n\n${a.note}` : ''))
  }

  if (extra.subpages?.length) {
    parts.push('## Pages', list(extra.subpages.map((p) => `[${p.name}](${absoluteUrl(p.path)}): ${p.line}`)))
  }

  if (build.stack.length) {
    const layers = (['Frontend', 'Backend', 'Cloud'] as const).filter((l) => build.stack.some((s) => s.layer === l))
    const stack = layers.map((layer) =>
      [`### ${layer}`, list(build.stack.filter((s) => s.layer === layer).map((s) => `**${s.name}**: ${s.detail}`))].join('\n\n'),
    )
    parts.push("## How it's built", ...(build.stackNote ? [build.stackNote] : []), ...stack)
  }

  if (build.process.length) parts.push('## Notes from the build', list(build.process))

  if (build.credits?.length) {
    parts.push('## Credits', list(build.credits.map((c) => `[${c.name}](${c.href}): ${c.note}`)))
  }

  if (build.cta) parts.push(`## ${build.cta.heading}`, `${build.cta.body}\n\n${build.cta.label}: ${href(build.cta.href)}`)

  parts.push(`By Nathan Watkins. More builds: ${absoluteUrl('/builds')}. A map of the site for agents: ${absoluteUrl('/llms.txt')}`)
  return parts.join('\n\n') + '\n'
}
