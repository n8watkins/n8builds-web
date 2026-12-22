/** Ends that are not the end of a sentence: "e.g.", "vs.", "Dr.", a lone initial. */
const ABBREVIATION = /(?:^|[\s("'])(?:e\.g|i\.e|vs|etc|approx|mr|mrs|ms|dr|st|[a-hj-z])\.$/i

/** A text's sentences, whole and in order, with single spaces inside. */
export function splitSentences(text: string): string[] {
  const out: string[] = []
  for (const piece of text.replace(/\s+/g, ' ').trim().split(/(?<=[.!?]["'”’)\]]*) (?=["'“‘([]*[\p{Lu}\d])/u)) {
    const last = out.at(-1)
    if (last !== undefined && ABBREVIATION.test(last)) out[out.length - 1] = `${last} ${piece}`
    else if (piece) out.push(piece)
  }
  return out
}
