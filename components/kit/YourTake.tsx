import { VOTES, type Note } from '@/lib/kit/notes'
import type { KitExample } from './types'
import { plain } from './ui'

/** The owner's take on one example: Keep, Refine or Drop, and a few words. Only the unlisted library has it. */
export default function YourTake({
  example,
  note,
  loaded,
  persistent,
  onNote,
  onAllNotes,
}: {
  example: KitExample
  note: Note | undefined
  /** This browser's notes have been read. */
  loaded: boolean
  persistent: boolean
  onNote: (patch: Partial<Note>) => void
  onAllNotes: () => void
}) {
  return (
    <section aria-labelledby="kit-take" data-kit-take="">
      <h2 id="kit-take" className="flex min-h-11 items-center text-base font-bold text-slate-50">
        Your take
      </h2>
      <div role="group" aria-label="Your take on it" className="grid grid-cols-3 gap-1.5">
        {VOTES.map((v) => (
          <button
            key={v}
            type="button"
            aria-pressed={note?.vote === v}
            onClick={() => onNote({ vote: note?.vote === v ? '' : v })}
            className="min-h-11 rounded-full border border-white/12 bg-white/4 px-2 text-sm font-semibold text-slate-300 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 aria-pressed:border-cyan-300/60 aria-pressed:bg-cyan-400/10 aria-pressed:text-cyan-100"
          >
            {v}
          </button>
        ))}
      </div>
      <textarea
        key={`${example.id}${loaded ? '' : '-loading'}`}
        defaultValue={note?.body ?? ''}
        onChange={(e) => onNote({ body: e.currentTarget.value })}
        maxLength={4000}
        rows={3}
        aria-label={`Your note on ${example.name}`}
        placeholder="What works? What would you change?"
        // 16px below the desktop size: iOS zooms the page in on anything smaller.
        className="mt-3 block w-full resize-y rounded-xl border border-white/12 bg-white/3 p-3 text-base text-slate-200 placeholder:text-slate-450 focus-visible:border-cyan-300/50 focus-visible:outline-2 focus-visible:outline-cyan-300 lg:text-sm"
      />
      <div className="mt-1 flex flex-wrap items-center justify-between gap-x-3">
        <span className="text-xs text-slate-450">{persistent ? 'Saved in this browser only' : 'Kept in this tab only. Copy your notes before you leave.'}</span>
        <button type="button" onClick={onAllNotes} className={`${plain} -mr-2`}>
          All notes
        </button>
      </div>
    </section>
  )
}
