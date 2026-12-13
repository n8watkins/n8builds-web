// Search on /blog (components/blog/NotionsList.tsx). Client-safe: no Sanity import.

type Searchable = {
  title?: string | null
  excerpt?: string | null
  topics?: readonly string[] | null
  tags?: readonly string[] | null
}

/** Lower case, accents off, and hyphens, underscores and punctuation read as spaces ("ai-coding" is "ai coding"). */
export function normalize(text: string): string {
  return text
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
}

/**
 * Whether a post matches what the visitor typed: every word of the query must
 * appear somewhere (part of a word counts, so "nativ" finds "native") in the title, the
 * excerpt, the topics or the tags. An empty query matches everything.
 */
export function matchesQuery(post: Searchable, query: string): boolean {
  const words = normalize(query).split(' ').filter(Boolean)
  if (words.length === 0) return true
  const haystack = normalize([post.title, post.excerpt, ...(post.topics ?? []), ...(post.tags ?? [])].filter(Boolean).join(' '))
  return words.every((w) => haystack.includes(w))
}
