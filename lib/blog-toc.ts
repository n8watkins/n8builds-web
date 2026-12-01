/**
 * Headings of a post body (Portable Text): the ids the renderer puts on them
 * and the table of contents built from the same list, so the two always agree.
 * h1 renders as an h2 (components/blog/portable-text.tsx), so it counts as level 2.
 */

export type TocItem = { id: string; text: string; level: 2 | 3 }

type Block = {
  _type?: string
  _key?: string
  style?: string
  children?: { _type?: string; text?: string }[]
  [key: string]: unknown
}

const RESERVED_IDS = new Set(['main-content'])

/** A heading's plain text: its spans joined, whitespace collapsed. */
export function headingText(block: Block): string {
  return (block.children ?? [])
    .map((c) => (typeof c?.text === 'string' ? c.text : ''))
    .join('')
    .replace(/\s+/g, ' ')
    .trim()
}

/** "Why N8's Notions?" becomes "why-n8s-notions". Never empty. */
export function slugifyHeading(text: string): string {
  const slug = text
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/['‘’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return slug || 'section'
}

function headingLevel(block: Block): 2 | 3 | null {
  if (block?._type !== 'block') return null
  if (block.style === 'h1' || block.style === 'h2') return 2
  if (block.style === 'h3') return 3
  return null
}

/** The h2 and h3 headings of a body, in order, with unique ids. */
export function buildToc(body: readonly unknown[] | null | undefined): TocItem[] {
  const used = new Set<string>(RESERVED_IDS)
  const items: TocItem[] = []
  for (const raw of body ?? []) {
    const block = raw as Block
    const level = headingLevel(block)
    if (!level) continue
    const text = headingText(block)
    if (!text) continue
    const base = slugifyHeading(text)
    let id = base
    for (let n = 2; used.has(id); n++) id = `${base}-${n}`
    used.add(id)
    items.push({ id, text, level })
  }
  return items
}

/**
 * The body with each heading block carrying its `headingId` (same order and
 * ids as buildToc), for the renderer to put on the element. Other blocks are
 * returned untouched.
 */
export function withHeadingIds<T>(body: readonly T[]): T[] {
  const toc = buildToc(body)
  let next = 0
  return body.map((raw) => {
    const block = raw as Block
    if (!headingLevel(block) || !headingText(block)) return raw
    return { ...block, headingId: toc[next++].id } as T
  })
}
