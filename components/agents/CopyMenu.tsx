'use client'
import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { FiCheck, FiChevronDown, FiCopy, FiExternalLink, FiFileText, FiLink } from 'react-icons/fi'
import { RiOpenaiFill } from 'react-icons/ri'
import { SiClaude } from 'react-icons/si'
import { useHydrated } from '@/hooks/useHydrated'
import { chatGptUrl, claudeUrl } from '@/lib/agents/open-in'
import { copyFetched } from '@/lib/copy-fetched'
import { copyText } from '@/lib/copy-text'

type Status = { text: string; ok: boolean } | null

const menuItems = (menu: HTMLElement | null) => Array.from(menu?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])

/** Focus the menu's item at `index`, wrapping around (-1 is the last). */
function focusAt(menu: HTMLElement | null, index: number) {
  const all = menuItems(menu)
  if (all.length) all[(index + all.length) % all.length].focus()
}

/**
 * A small "Copy" menu for a page that has a Markdown copy: copy its link, copy
 * it as Markdown, view the Markdown, or open ChatGPT or Claude with a short
 * prompt that names the Markdown address. Used on /agents for each tool, and
 * ready for the build pages (BuildPageView's `copyMenu`, off until the owner
 * has seen it).
 *
 * A menu button (WAI-ARIA APG): Enter, Space or Down opens it on the first
 * item, Up on the last; Up, Down, Home and End move; Escape closes it and
 * returns to the button; Tab or a tap outside closes it. Every item is 44px
 * tall for touch. What happened is said on the button for a moment and
 * announced to screen readers.
 */
export default function CopyMenu({
  name,
  pageUrl,
  markdownUrl,
  prompt,
  align = 'start',
  className = '',
}: {
  /** What the page is about, for the menu's accessible name ("pass-env guide"). */
  name: string
  /** The page's public address, for Copy link. */
  pageUrl: string
  /** The Markdown copy's address: absolute or a site path. */
  markdownUrl: string
  /** The short prompt for Open in ChatGPT and Claude: it names only public addresses. */
  prompt: string
  /** Which edge of the button the menu lines up with. */
  align?: 'start' | 'end'
  className?: string
}) {
  const [open, setOpen] = useState(false)
  const [status, setStatus] = useState<Status>(null)
  const [busy, setBusy] = useState(false)
  const hydrated = useHydrated()
  const button = useRef<HTMLButtonElement>(null)
  const menu = useRef<HTMLDivElement>(null)
  const root = useRef<HTMLDivElement>(null)
  const timer = useRef<number | undefined>(undefined)
  const menuId = useId()

  const items = () => menuItems(menu.current)
  const focusItem = (index: number) => focusAt(menu.current, index)

  // Open: focus the item asked for once the menu is in the page.
  const pending = useRef<number | null>(null)
  useEffect(() => {
    if (open && pending.current !== null) {
      focusAt(menu.current, pending.current)
      pending.current = null
    }
  }, [open])

  // A tap or click outside closes it, without moving focus.
  useEffect(() => {
    if (!open) return
    const onPointer = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', onPointer)
    return () => document.removeEventListener('pointerdown', onPointer)
  }, [open])

  useEffect(() => () => window.clearTimeout(timer.current), [])

  const openAt = (index: number) => {
    pending.current = index
    setOpen(true)
  }
  const close = (refocus = true) => {
    setOpen(false)
    if (refocus) button.current?.focus()
  }
  const say = (next: Status) => {
    setStatus(next)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setStatus(null), 2500)
  }

  const copyLink = async () => {
    close()
    const ok = await copyText(pageUrl)
    say(ok ? { text: 'Link copied', ok } : { text: "Couldn't copy", ok })
  }
  const copyMarkdown = async () => {
    close()
    setBusy(true)
    const ok = await copyFetched(markdownUrl)
    setBusy(false)
    say(ok ? { text: 'Markdown copied', ok } : { text: "Couldn't copy", ok })
  }

  const onButtonKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      openAt(0)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      openAt(-1)
    }
  }

  const onMenuKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const all = items()
    const at = all.indexOf(document.activeElement as HTMLElement)
    if (e.key === 'ArrowDown') focusItem(at + 1)
    else if (e.key === 'ArrowUp') focusItem(at - 1)
    else if (e.key === 'Home') focusItem(0)
    else if (e.key === 'End') focusItem(-1)
    else if (e.key === 'Escape') close()
    else if (e.key === 'Tab') return setOpen(false)
    else if (e.key === ' ' && document.activeElement?.tagName === 'A') (document.activeElement as HTMLElement).click()
    else return
    e.preventDefault()
  }

  const item =
    'flex min-h-11 w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm font-medium text-slate-200 outline-none transition-colors hover:bg-white/6 hover:text-slate-50 focus-visible:bg-white/8 focus-visible:text-slate-50 focus-visible:ring-2 focus-visible:ring-cyan-300/70 [&_svg]:h-4 [&_svg]:w-4 [&_svg]:shrink-0 [&_svg]:text-cyan-300'
  const external = (label: string, href: string, icon: ReactNode) => (
    <a role="menuitem" tabIndex={-1} href={href} target="_blank" rel="noopener noreferrer" className={item} onClick={() => close(false)}>
      {icon}
      <span className="flex-1">{label}</span>
      <FiExternalLink aria-hidden="true" className="!h-3.5 !w-3.5 !text-slate-500" />
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  )

  return (
    <div ref={root} className={`relative inline-block ${className}`} data-copy-menu="">
      <button
        ref={button}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-label={`Copy or open the ${name}`}
        disabled={!hydrated || busy}
        onClick={() => (open ? close() : openAt(0))}
        onKeyDown={onButtonKey}
        className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/12 bg-white/4 px-3.5 text-sm font-semibold text-slate-200 transition-colors duration-200 hover:border-cyan-300/35 hover:bg-white/8 hover:text-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 disabled:cursor-wait aria-expanded:border-cyan-300/40 aria-expanded:bg-white/8 [&_svg]:h-4 [&_svg]:w-4"
      >
        {status ? (
          status.ok ? <FiCheck aria-hidden="true" className="text-emerald-400" /> : <FiCopy aria-hidden="true" />
        ) : (
          <FiCopy aria-hidden="true" className="text-cyan-300" />
        )}
        <span aria-hidden="true">{busy ? 'Copying…' : (status?.text ?? 'Copy')}</span>
        <FiChevronDown aria-hidden="true" className={`!h-3.5 !w-3.5 text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      <span className="sr-only" aria-live="polite">
        {status?.text ?? ''}
      </span>

      {open && (
        <div
          ref={menu}
          id={menuId}
          role="menu"
          aria-label={`Copy or open the ${name}`}
          onKeyDown={onMenuKey}
          className={`absolute top-full z-30 mt-2 w-64 max-w-[calc(100vw-2rem)] rounded-xl border border-white/10 bg-[#0a1628] p-1.5 shadow-2xl shadow-black/50 ring-1 ring-black/20 ${
            align === 'end' ? 'right-0' : 'left-0'
          }`}
        >
          <button role="menuitem" tabIndex={-1} type="button" className={item} onClick={copyLink}>
            <FiLink aria-hidden="true" />
            Copy link
          </button>
          <button role="menuitem" tabIndex={-1} type="button" className={item} onClick={copyMarkdown}>
            <FiCopy aria-hidden="true" />
            Copy as Markdown
          </button>
          {external('View as Markdown', markdownUrl, <FiFileText aria-hidden="true" />)}
          <div role="separator" className="my-1.5 h-px bg-white/8" />
          {external('Open in ChatGPT', chatGptUrl(prompt), <RiOpenaiFill aria-hidden="true" />)}
          {external('Open in Claude', claudeUrl(prompt), <SiClaude aria-hidden="true" />)}
        </div>
      )}
    </div>
  )
}
