// Reading time for a blog post. Client-safe (no Sanity import): the cards are client components.

/** Adult silent-reading speed the estimate assumes. */
export const WORDS_PER_MINUTE = 225

type Span = { text?: unknown }
type PortableTextBlock = { _type?: string; children?: Span[] }

/**
 * Words in a Portable Text body. Only text blocks count: images, `youtube` and
 * `tweet` blocks (and anything else that is not a block) count as zero.
 */
export function countWords(body: readonly PortableTextBlock[] | null | undefined): number {
  if (!Array.isArray(body)) return 0
  let words = 0
  for (const block of body) {
    if (block?._type !== 'block' || !Array.isArray(block.children)) continue
    const text = block.children.map((c: Span) => (typeof c?.text === 'string' ? c.text : '')).join('')
    words += text.split(/\s+/).filter(Boolean).length
  }
  return words
}

/** Whole minutes to read `words` words, rounded to the nearest minute, never below 1. */
export function readingMinutes(words: number | null | undefined): number {
  const n = typeof words === 'number' && Number.isFinite(words) ? Math.max(0, words) : 0
  return Math.max(1, Math.round(n / WORDS_PER_MINUTE))
}

/**
 * A post's reading time in minutes: from its body when the page fetched it,
 * otherwise from the `words` count the list queries compute in GROQ. Null when
 * the post has neither (so nothing is shown rather than a wrong "1 min read").
 */
export function postReadingMinutes(post: {
  body?: readonly PortableTextBlock[] | null
  words?: number | null
}): number | null {
  if (Array.isArray(post.body)) return readingMinutes(countWords(post.body))
  if (typeof post.words === 'number') return readingMinutes(post.words)
  return null
}

export const readingTimeLabel = (minutes: number) => `${minutes} min read`
