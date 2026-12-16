import { builds } from '@/data/builds'
import { toolsIBuilt } from '@/data/loadout'
import { GUIDES } from '@/lib/agents/guides'
import { llmsText } from '@/lib/agents/llms'
import { getAllPosts } from '@/lib/sanity'
import { absoluteUrl } from '@/lib/seo'

// A map of the site for coding agents and LLMs (lib/agents/llms.ts), built
// from the same data as the pages. Revalidated like /blog, so a new post shows
// up without a deploy. A Sanity error throws on purpose: during a
// revalidation Next keeps serving the last good file instead of one with
// every post missing.
export const revalidate = 21600

export async function GET() {
  const posts = await getAllPosts()
  const text = llmsText({
    guides: GUIDES,
    builds,
    tools: toolsIBuilt,
    posts,
    contact: [
      { label: 'Contact form', href: absoluteUrl('/#contact') },
      { label: 'Email', href: 'mailto:contact@n8builds.dev' },
      { label: 'GitHub', href: 'https://github.com/n8watkins' },
      { label: 'X', href: 'https://x.com/n8watkins' },
    ],
  })
  return new Response(text, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
}
