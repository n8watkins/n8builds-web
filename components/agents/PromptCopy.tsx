'use client'
import { useEffect, useRef, useState } from 'react'
import { FiCheck, FiCopy } from 'react-icons/fi'
import { useHydrated } from '@/hooks/useHydrated'
import { copyText } from '@/lib/copy-text'

/**
 * A prompt to paste into a coding agent, shown in full, with a Copy button.
 * The text is in the page, so it can also be selected by hand before the
 * script loads; the button waits for hydration, as the share buttons do.
 */
export default function PromptCopy({ id, prompt }: { id: string; prompt: string }) {
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle')
  const hydrated = useHydrated()
  const timer = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(timer.current), [])

  const copy = async () => {
    const ok = await copyText(prompt)
    setState(ok ? 'copied' : 'failed')
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setState('idle'), 2500)
  }

  return (
    <div className="rounded-xl border border-white/8 bg-[#06101f] p-3.5 sm:p-4">
      <div className="flex items-center justify-between gap-3">
        <span id={`${id}-label`} className="font-mono text-[0.7rem] font-bold uppercase tracking-[0.18em] text-slate-450">
          Prompt
        </span>
        <button
          type="button"
          onClick={copy}
          disabled={!hydrated}
          aria-describedby={`${id}-label`}
          className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-cyan-400 px-3.5 text-sm font-bold text-darkBlue transition-colors hover:bg-cyan-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 disabled:cursor-wait disabled:opacity-70 [&_svg]:h-4 [&_svg]:w-4"
        >
          {state === 'copied' ? <FiCheck aria-hidden="true" /> : <FiCopy aria-hidden="true" />}
          <span aria-live="polite">{state === 'copied' ? 'Copied' : state === 'failed' ? "Couldn't copy" : 'Copy prompt'}</span>
        </button>
      </div>
      <p id={id} className="mt-3 font-mono text-[0.8rem] leading-relaxed text-pretty text-slate-200 [overflow-wrap:anywhere] sm:text-sm">
        {prompt}
      </p>
    </div>
  )
}
