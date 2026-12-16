import { notFound } from 'next/navigation'
import { builds, getBuild } from '@/data/builds'
import { gamePage } from '@/data/n8games'
import { N8GAMES_GAMES } from '@/data/n8games/games'
import { buildMarkdown, buildPath } from '@/lib/agents/build-markdown'
import { absoluteUrl } from '@/lib/seo'

// A build page as Markdown (lib/agents/build-markdown.ts), from the same
// entry in data/builds.tsx as the page. Its public address is
// /builds/<slug>.md, rewritten here in next.config.mjs: a route segment
// cannot end in ".md" beside the page's own [slug].
export const dynamicParams = false

export function generateStaticParams() {
  return builds.map((b) => ({ slug: b.slug }))
}

export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const build = getBuild(slug)
  if (!build) notFound()
  const subpages =
    slug === 'n8games' ? N8GAMES_GAMES.map((g) => ({ name: g.name, path: gamePage(g.slug), line: g.card.line })) : undefined
  return new Response(buildMarkdown(build, { subpages }), {
    headers: {
      'Content-Type': 'text/markdown; charset=utf-8',
      // The page is the canonical copy; this is the same content as text.
      Link: `<${absoluteUrl(buildPath(slug))}>; rel="canonical"`,
    },
  })
}
