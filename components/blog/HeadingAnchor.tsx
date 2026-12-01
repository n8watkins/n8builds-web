'use client'
import { useEffect, useRef, useState } from 'react'
import { FiCheck, FiLink } from 'react-icons/fi'

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    // Insecure context or an old browser: select a hidden field and copy.
    const field = document.createElement('textarea')
    field.value = text
    field.setAttribute('readonly', '')
    field.style.position = 'fixed'
    field.style.opacity = '0'
    document.body.appendChild(field)
    field.select()
    const ok = document.execCommand('copy')
    field.remove()
    return ok
  }
}

/**
 * The "copy link to this section" button after an h2 or h3. Shown on hover of
 * the heading and whenever it has keyboard focus; on touch screens, where
 * there is no hover, it stays faintly visible. Says "Copied" for a moment.
 */
export default function HeadingAnchor({ id, label }: { id: string; label: string }) {
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle')
  const timer = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(timer.current), [])

  const copy = async () => {
    const url = new URL(window.location.href)
    url.hash = id
    const ok = await copyText(url.toString())
    // The address bar follows, so the link can also be copied from there.
    window.history.replaceState(null, '', `#${id}`)
    setState(ok ? 'copied' : 'failed')
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setState('idle'), 1800)
  }

  const shown = state !== 'idle'
  return (
    <button
      type="button"
      onClick={copy}
      aria-label={`Copy link to the section "${label}"`}
      className={`ml-2 inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-md px-1.5 align-middle font-sans text-sm font-medium transition-[opacity,color,background-color] duration-150 motion-reduce:transition-none hover:bg-white/6 hover:text-cyan-300 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 group-hover/heading:opacity-100 ${
        shown ? 'opacity-100' : 'opacity-0 [@media(hover:none)]:opacity-50'
      } ${state === 'copied' ? 'text-emerald-400' : state === 'failed' ? 'text-amber-300' : 'text-slate-450'}`}
    >
      {state === 'copied' ? <FiCheck className="h-4 w-4" aria-hidden="true" /> : <FiLink className="h-4 w-4" aria-hidden="true" />}
      {shown && <span>{state === 'copied' ? 'Copied' : "Couldn't copy"}</span>}
      <span role="status" aria-live="polite" className="sr-only">
        {state === 'copied' ? 'Link copied' : state === 'failed' ? "Couldn't copy the link" : ''}
      </span>
    </button>
  )
}
