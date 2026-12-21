'use client'
import { useEffect, useRef, useState } from 'react'
import { LuCopy, LuX } from 'react-icons/lu'
import { describeValues, exampleHash, type ExampleMeta } from '@/lib/kit/address'
import { notesText, VOTE_MEANINGS, VOTES, type Notes } from '@/lib/kit/notes'

/**
 * Every note in this browser, each with its vote, its settings and a link back to it as
 * it was, and one button that copies them all as text to send.
 */
export default function NotesDialog({
  open,
  onClose,
  notes,
  catalog,
  persistent,
  onOpenExample,
  onCopied,
}: {
  open: boolean
  onClose: () => void
  notes: Notes
  catalog: readonly ExampleMeta[]
  persistent: boolean
  onOpenExample: (hash: string) => void
  onCopied: (text: string) => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const [manual, setManual] = useState<string | null>(null)
  const manualRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])
  useEffect(() => {
    if (manual) manualRef.current?.select()
  }, [manual])

  const page = typeof window === 'undefined' ? '' : `${window.location.origin}${window.location.pathname}`
  const copyAll = async () => {
    const text = notesText(notes, catalog, page)
    try {
      await navigator.clipboard.writeText(text)
      setManual(null)
      onCopied('Notes copied')
    } catch {
      // No clipboard here (an old browser, or permission refused): select the text to copy by hand.
      setManual(text)
    }
  }

  return (
    <dialog
      ref={ref}
      aria-labelledby="kit-notes-title"
      onClose={() => {
        setManual(null)
        onClose()
      }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className="m-auto max-h-[min(42rem,calc(100dvh-2rem))] w-[min(36rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-white/10 bg-[#0a1120] p-0 text-slate-300 shadow-2xl backdrop:bg-black/60"
    >
      <div className="flex max-h-[inherit] flex-col">
        <div className="flex items-center justify-between gap-4 border-b border-white/8 px-5 py-3">
          <h2 id="kit-notes-title" className="text-lg font-bold text-slate-50">
            Your notes
          </h2>
          <button type="button" onClick={onClose} className="-mr-2 inline-flex size-11 items-center justify-center rounded-lg text-slate-400 transition-colors hover:text-cyan-200 focus-visible:outline-2 focus-visible:outline-cyan-300">
            <LuX aria-hidden="true" className="size-5" />
            <span className="sr-only">Close</span>
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
          <p className="text-sm leading-relaxed text-[#9cadc5]">
            {VOTES.map((v) => (
              <span key={v} className="mr-3 inline-block">
                <span className="font-semibold text-slate-200">{v}</span>: {VOTE_MEANINGS[v]}.
              </span>
            ))}
          </p>
          {notes.size === 0 ? (
            <p className="mt-6 text-sm text-slate-400">No notes yet. Pick Keep, Refine or Drop under an example, or write a line about it.</p>
          ) : (
            <ol className="mt-4 divide-y divide-white/8">
              {[...notes].flatMap(([id, note]) => {
                const meta = catalog.find((m) => m.id === id)
                if (!meta) return []
                const hash = exampleHash(meta, note.values)
                return (
                  <li key={id} className="py-3" data-note={id}>
                    <div className="flex items-center justify-between gap-3">
                      <a
                        href={hash}
                        onClick={(e) => {
                          if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
                          e.preventDefault()
                          onOpenExample(hash)
                        }}
                        className="inline-flex min-h-11 items-center font-semibold text-slate-50 underline decoration-white/25 underline-offset-4 transition-colors hover:text-cyan-200 focus-visible:outline-2 focus-visible:outline-cyan-300"
                      >
                        {meta.name}
                      </a>
                      <span className={`text-sm font-semibold ${note.vote ? 'text-cyan-200' : 'text-slate-500'}`}>{note.vote || 'No vote'}</span>
                    </div>
                    {meta.controls.length > 0 && <p className="text-xs leading-relaxed text-slate-400">{describeValues(meta, note.values)}</p>}
                    {note.body.trim() && <p className="mt-1.5 text-sm leading-relaxed break-words whitespace-pre-wrap text-slate-300">{note.body.trim()}</p>}
                  </li>
                )
              })}
            </ol>
          )}
          {manual && (
            <textarea
              ref={manualRef}
              readOnly
              value={manual}
              aria-label="Your notes as text: select it all and copy"
              rows={8}
              className="mt-4 w-full rounded-lg border border-white/12 bg-[#050812] p-3 font-mono text-xs text-slate-300 focus-visible:outline-2 focus-visible:outline-cyan-300"
            />
          )}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/8 px-5 py-3">
          <span className="text-xs text-slate-500">{persistent ? 'Saved in this browser only' : 'Kept in this tab only. Copy them before you leave.'}</span>
          <button
            type="button"
            onClick={copyAll}
            disabled={notes.size === 0}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-cyan-300/40 bg-cyan-400/10 px-4 text-sm font-semibold text-cyan-100 transition-colors hover:bg-cyan-400/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <LuCopy aria-hidden="true" className="size-4" />
            Copy all notes
          </button>
        </div>
      </div>
    </dialog>
  )
}
