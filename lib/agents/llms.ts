import { buildMarkdownPath } from '@/lib/agents/build-markdown'
import { guidePath, type AgentGuide } from '@/lib/agents/guides'
import { absoluteUrl } from '@/lib/seo'

/**
 * /llms.txt (app/llms.txt/route.ts): a plain-text map of the site for coding
 * agents and LLMs, in the llms.txt form (llmstxt.org): a title, a one-line
 * summary in a quote, a short note, then sections of links with a line each.
 *
 * Generated from the same data as the pages (the guides, data/builds.tsx,
 * data/loadout.tsx's tools and the published posts), so it cannot go stale.
 * Pure: the route passes the data in, and so do the unit tests.
 */

export interface LlmsInput {
  guides: AgentGuide[]
  builds: { slug: string; name: string; tagline: string; category: string }[]
  /** Other tools with a repo and no guide (data/loadout.tsx's toolsIBuilt). */
  tools: { id: string; name: string; pitch: string; github: string }[]
  posts: { title?: string; slug?: { current?: string }; excerpt?: string }[]
  /** Ways to reach Nathan: a label and an address each. */
  contact: { label: string; href: string }[]
}

const line = (name: string, url: string, text?: string) => `- [${name}](${url})${text ? `: ${text}` : ''}`
const oneLine = (s: string) => s.replace(/\s+/g, ' ').trim()

export function llmsText({ guides, builds, tools, posts, contact }: LlmsInput): string {
  const guided = new Set<string>(guides.map((g) => g.slug))
  const sections: [string, string[]][] = [
    [
      'Dev tools: setup guides for coding agents',
      guides.map((g) => line(g.name, absoluteUrl(guidePath(g.slug)), oneLine(g.summary))),
    ],
    [
      'Builds',
      builds
        .filter((b) => !guided.has(b.slug))
        .map((b) => line(b.name, absoluteUrl(buildMarkdownPath(b.slug)), `${oneLine(b.tagline)} (${b.category})`)),
    ],
    [
      'More open-source tools',
      tools.filter((t) => !guided.has(t.id)).map((t) => line(t.name, t.github, oneLine(t.pitch))),
    ],
    [
      "N8's Notions",
      posts
        .filter((p) => p.title && p.slug?.current)
        .map((p) => line(oneLine(p.title!), absoluteUrl(`/blog/${p.slug!.current}/markdown`), p.excerpt ? oneLine(p.excerpt) : undefined)),
    ],
    ['Contact', contact.map((c) => line(c.label, c.href))],
    [
      'Optional',
      [
        line('All builds and the build log', absoluteUrl('/builds')),
        line('Sitemap', absoluteUrl('/sitemap.xml')),
        line("N8's Notions as RSS", absoluteUrl('/blog/rss.xml')),
      ],
    ],
  ]

  const head = [
    '# n8builds',
    '> Nathan Watkins builds apps, desktop tools, Chrome extensions and open-source dev tools for working with coding agents, and writes about it in N8\'s Notions.',
    'Every build below links to a plain Markdown copy of its page. The dev tools come first, each with a setup guide written for coding agents: what it is for, how to install it, how to check that it worked, and the rules an agent must follow while using it.',
  ]
  const body = sections.filter(([, items]) => items.length > 0).map(([title, items]) => `## ${title}\n\n${items.join('\n')}`)
  return [...head, ...body].join('\n\n') + '\n'
}
