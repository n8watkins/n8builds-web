/**
 * "Release", beside a release's build and date: the same small badge on
 * /builds, build pages and the homepage. Its own file, so the homepage's rows
 * (LogRowView, drawn in the browser too) don't bring the /builds entry along.
 */
export function ReleaseBadge() {
  return (
    <span className="rounded-full border border-cyan-400/30 bg-cyan-400/10 px-1.5 py-px font-mono text-[0.6rem] font-bold tracking-wider text-cyan-300 uppercase">
      Release
    </span>
  )
}
