import type { Build } from '@/data/builds'

/**
 * A desktop app's why and build on its preview page (owner, 2026-12-16: "the
 * why and the build should be simpler and on brand"): the why in a couple of
 * his sentences, then the build as one line and a few measured figures that
 * read at a glance, never a paragraph. A build with no `pitch` (Scribe) shows
 * its `problem` and `solution` the same way, without figures.
 */
export default function BuildPitch({ build }: { build: Build }) {
  const why = build.pitch?.why ?? build.problem
  const lead = build.pitch?.lead ?? build.solution
  const facts = build.pitch?.facts ?? []
  return (
    <section id="story" aria-label="Why I built it, and the build" className="scroll-mt-24" data-build-pitch>
      <div className="overflow-hidden rounded-2xl border border-white/8 bg-white/3">
        {why ? (
          <div className="px-5 py-5 sm:px-6">
            <h2 className="text-xs font-bold tracking-widest text-slate-400 uppercase">Why I built it</h2>
            <p className="mt-2 text-[1.05rem] leading-relaxed text-pretty text-slate-200" data-pitch-why>
              {why}
            </p>
          </div>
        ) : null}
        <div className="border-t border-white/6 bg-linear-to-br from-cyan-500/[0.07] to-blue-600/[0.07] px-5 py-5 sm:px-6">
          <h2 className="text-xs font-bold tracking-widest text-cyan-400 uppercase">The build</h2>
          <p className="mt-2 text-lg leading-snug font-semibold text-pretty text-slate-50" data-pitch-lead>
            {lead}
          </p>
          {facts.length ? (
            // Full rows only: four figures in one row from 640px, six in two rows of three.
            <ul className={`mt-4 grid grid-cols-2 gap-2.5 ${facts.length === 4 ? 'sm:grid-cols-4' : 'sm:grid-cols-3'}`} data-pitch-facts>
              {facts.map((f) => (
                <li key={f.value} className="rounded-xl border border-white/8 bg-[#0a1428]/70 px-3 py-3 sm:px-3.5">
                  <span className="block text-base leading-tight font-bold text-cyan-200 sm:text-lg">{f.value}</span>
                  <span className="mt-1 block text-[0.8rem] leading-snug text-slate-400">{f.label}</span>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </div>
    </section>
  )
}
