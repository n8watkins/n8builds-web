/**
 * A post's optional TL;DR: a short plain-text summary set apart in a box above
 * the article. Blank lines in the text start a new paragraph.
 */
export default function TldrBox({ text }: { text: string }) {
  const paragraphs = text
    .split(/\n\s*\n/)
    .map((p) => p.replace(/\s+/g, ' ').trim())
    .filter(Boolean)
  if (paragraphs.length === 0) return null
  return (
    <aside
      aria-label="Summary"
      className="mt-6 rounded-xl border border-cyan-400/20 border-l-[3px] border-l-cyan-400 bg-linear-to-br from-cyan-400/[0.07] to-slate-900/60 px-5 py-4"
    >
      <p className="mb-2 font-mono text-[0.7rem] font-bold uppercase tracking-[0.22em] text-cyan-400">TL;DR</p>
      <div className="space-y-2 text-[1.125rem] leading-[1.7] text-slate-200">
        {paragraphs.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </div>
    </aside>
  )
}
