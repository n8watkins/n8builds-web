import { formatPostDate } from '@/lib/blog-utils'
import { parseTweet } from '@/lib/tweet'
import { parseYouTubeId, youTubeWatchUrl } from '@/lib/youtube'

/**
 * A post as clean Markdown, for "Copy Markdown" and /blog/<slug>/markdown.
 *
 * Pure (no Sanity client, no React), so the unit tests need no browser. It reads
 * the same post data as the page and the same body blocks as
 * components/blog/portable-text.tsx: block styles normal/h1-h4/blockquote,
 * bullet and numbered lists, strong/em/code/link marks, images, code blocks,
 * YouTube videos and X posts. A block it does not know is skipped, never thrown on.
 */

export type MarkdownPost = {
  title?: string
  slug?: { current?: string }
  excerpt?: string
  tldr?: string
  author?: string
  publishedAt?: string
  body?: unknown[]
}

const DEFAULT_AUTHOR = 'Nathan "n8" Watkins'

const text = (v: unknown): string => (typeof v === 'string' ? v.trim() : '')
const isObject = (v: unknown): v is Record<string, any> => typeof v === 'object' && v !== null

/** Wrap text in a mark's marker, keeping the spaces outside it (`** a **` is not bold). */
function wrap(s: string, marker: string): string {
  const match = /^(\s*)([\s\S]*?)(\s*)$/.exec(s)!
  if (!match[2]) return s
  return `${match[1]}${marker}${match[2]}${marker}${match[3]}`
}

function code(s: string): string {
  if (!s.trim()) return s
  // A fence one backtick longer than any run inside the text.
  const longest = Math.max(0, ...(s.match(/`+/g) ?? []).map((r) => r.length))
  const fence = '`'.repeat(longest + 1)
  const pad = s.startsWith('`') || s.endsWith('`') ? ' ' : ''
  return `${fence}${pad}${s}${pad}${fence}`
}

const escapeLinkText = (s: string) => s.replace(/([[\]])/g, '\\$1')
const escapeUrl = (s: string) => s.replace(/\(/g, '%28').replace(/\)/g, '%29').replace(/\s/g, '%20')

/** The text of a block's spans with its marks (strong, em, code, link) as Markdown. */
function inline(block: Record<string, any>): string {
  const defs = new Map<string, Record<string, any>>()
  for (const d of Array.isArray(block.markDefs) ? block.markDefs : []) {
    if (isObject(d) && typeof d._key === 'string') defs.set(d._key, d)
  }
  let out = ''
  for (const child of Array.isArray(block.children) ? block.children : []) {
    if (!isObject(child) || typeof child.text !== 'string') continue
    const marks: string[] = Array.isArray(child.marks) ? child.marks : []
    const hasCode = marks.includes('code')
    let s = hasCode ? code(child.text) : child.text
    if (marks.includes('strong')) s = wrap(s, '**')
    if (marks.includes('em')) s = wrap(s, '*')
    for (const mark of marks) {
      const def = defs.get(mark)
      const href = def?._type === 'link' ? text(def.href) : ''
      if (href && s.trim()) {
        const lead = /^\s*/.exec(s)![0]
        const trail = /\s*$/.exec(s)![0]
        const label = s.trim()
        s = `${lead}[${hasCode ? label : escapeLinkText(label)}](${escapeUrl(href)})${trail}`
      }
    }
    out += s
  }
  return out.trim()
}

/** A line of an `a [label](url)` kind: a link with its caption after it, or the bare address. */
function linkLine(url: string, caption: string): string {
  return caption ? `[${escapeLinkText(caption)}](${escapeUrl(url)})` : `<${url}>`
}

function codeBlock(value: Record<string, any>): string {
  const body = typeof value.code === 'string' ? value.code.replace(/\s+$/, '') : ''
  if (!body.trim()) return ''
  const language = text(value.language).replace(/[^\w+#.-]/g, '')
  const longest = Math.max(2, ...(body.match(/`{3,}/g) ?? []).map((r) => r.length))
  const fence = '`'.repeat(longest + 1)
  return `${fence}${language}\n${body}\n${fence}`
}

const HEADING: Record<string, string> = { h1: '##', h2: '##', h3: '###', h4: '####' }

/** The body's blocks as Markdown blocks, in order. */
function bodyBlocks(body: unknown[]): string[] {
  const out: string[] = []
  // Consecutive list items are one list: no blank line between them.
  let list: string[] = []
  const flush = () => {
    if (list.length) out.push(list.join('\n'))
    list = []
  }
  const counters: number[] = []

  for (const raw of body) {
    if (!isObject(raw)) continue
    const type = raw._type

    if (type === 'block') {
      const content = inline(raw)
      if (typeof raw.listItem === 'string') {
        if (!content) continue
        const level = Math.max(1, Math.min(6, Number(raw.level) || 1))
        const numbered = raw.listItem === 'number'
        counters.length = level
        if (numbered) counters[level - 1] = (counters[level - 1] ?? 0) + 1
        else counters[level - 1] = 0
        const indent = '  '.repeat(level - 1)
        list.push(`${indent}${numbered ? `${counters[level - 1]}.` : '-'} ${content.replace(/\n+/g, ' ')}`)
        continue
      }
      flush()
      counters.length = 0
      if (!content) continue
      const style = typeof raw.style === 'string' ? raw.style : 'normal'
      if (HEADING[style]) out.push(`${HEADING[style]} ${content.replace(/\n+/g, ' ')}`)
      else if (style === 'blockquote') out.push(content.split('\n').map((l) => `> ${l}`.trimEnd()).join('\n'))
      else out.push(content)
      continue
    }

    flush()
    counters.length = 0

    if (type === 'image') {
      // A still version stands in for an animated picture, which Markdown cannot show.
      const url = text(raw.stillUrl) || text(raw.url)
      if (!url) continue
      const alt = text(raw.alt).replace(/[[\]]/g, '').replace(/\s+/g, ' ')
      const caption = text(raw.caption)
      out.push(`![${alt}](${escapeUrl(url)})${caption ? `\n\n*${caption.replace(/\*/g, '\\*')}*` : ''}`)
    } else if (type === 'code') {
      const block = codeBlock(raw)
      if (block) out.push(block)
    } else if (type === 'youtube') {
      const id = parseYouTubeId(raw.url)
      if (id) out.push(linkLine(youTubeWatchUrl(id), text(raw.caption)))
    } else if (type === 'tweet') {
      const post = parseTweet(raw.url)
      if (post) out.push(linkLine(post.url, text(raw.caption)))
    }
    // introAnchor and anything unknown: skipped.
  }
  flush()
  return out
}

/** The whole post as Markdown: title, excerpt, byline and link, the TL;DR, then the body. */
export function postMarkdown(post: MarkdownPost, canonicalUrl: string): string {
  const parts: string[] = []
  const title = text(post.title)
  if (title) parts.push(`# ${title.replace(/\n+/g, ' ')}`)
  const excerpt = text(post.excerpt)
  if (excerpt) parts.push(excerpt)

  const author = text(post.author) || DEFAULT_AUTHOR
  const date = post.publishedAt && !Number.isNaN(new Date(post.publishedAt).getTime()) ? formatPostDate(post.publishedAt) : ''
  parts.push(`By ${author}${date ? `, ${date}` : ''}\n\n${canonicalUrl}`)

  const tldr = text(post.tldr)
  if (tldr) parts.push(`**TL;DR:** ${tldr}`)

  parts.push(...bodyBlocks(Array.isArray(post.body) ? post.body : []))
  return `${parts.join('\n\n')}\n`
}
