import { notFound } from 'next/navigation'
import { GUIDES, getGuide, guideMarkdown } from '@/lib/agents/guides'

// A setup guide for coding agents, as Markdown, at /agents/<tool>.md
// (lib/agents/guides.ts). Static: only the guides' own addresses exist.
export const dynamicParams = false

export function generateStaticParams() {
  return GUIDES.map((g) => ({ file: `${g.slug}.md` }))
}

export async function GET(_req: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params
  const guide = file.endsWith('.md') ? getGuide(file.slice(0, -3)) : undefined
  if (!guide) notFound()
  return new Response(guideMarkdown(guide), {
    headers: { 'Content-Type': 'text/markdown; charset=utf-8' },
  })
}
