'use client'
import { useState } from 'react'
import { FiCheck, FiFileText, FiLink, FiMail } from 'react-icons/fi'
import { FaLinkedinIn, FaXTwitter } from 'react-icons/fa6'
import { copyText } from '@/lib/copy-text'
import { useHydrated } from '@/hooks/useHydrated'

/** The X compose link for a post: its title, its link and a credit to @n8watkins. */
export function xShareUrl(title: string, url: string) {
  const params = new URLSearchParams({ text: title, url, via: 'n8watkins' })
  return `https://x.com/intent/post?${params}`
}

/** The LinkedIn share dialog for a post's link. */
export function linkedInShareUrl(url: string) {
  return `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`
}

/** A mail to write: the title as the subject, the title and the link as the body. */
export function emailShareUrl(title: string, url: string) {
  return `mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(`${title}\n${url}`)}`
}

/** Where a post's Markdown copy is served (app/blog/[slug]/markdown). A ".md" address is not used: Cloudflare answers it as a missing file before the app sees it. */
export function markdownPath(url: string) {
  return `${new URL(url).pathname.replace(/\/$/, '')}/markdown`
}

type Status = 'idle' | 'copied' | 'failed'

/**
 * Copy the post's Markdown. It is fetched on the click, so the page carries no
 * second copy of the article. Safari only allows a copy inside the click, so
 * the pending text goes to the clipboard as a promise where that is supported.
 */
async function copyMarkdown(path: string): Promise<boolean> {
  const load = async () => {
    const res = await fetch(path)
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    return res.text()
  }
  try {
    if (typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write) {
      const blob = load().then((t) => new Blob([t], { type: 'text/plain' }))
      await navigator.clipboard.write([new ClipboardItem({ 'text/plain': blob })])
      return true
    }
    return await copyText(await load())
  } catch {
    try {
      return await copyText(await load())
    } catch {
      return false
    }
  }
}

/**
 * "Share this note" at the end of a post: open X, LinkedIn or a mail with the
 * post filled in, copy the link, or copy the whole post as Markdown. The copies
 * fall back to selecting text when the Clipboard API isn't available (an
 * insecure context or an old browser).
 */
export default function ShareBar({ title, url }: { title: string; url: string }) {
  const [copied, setCopied] = useState<Status>('idle')
  const [markdown, setMarkdown] = useState<Status | 'busy'>('idle')
  // The buttons are server-rendered: a click before hydration would do nothing,
  // so they stay disabled until their handlers exist (as the contact form's Send).
  const hydrated = useHydrated()

  const copy = async () => {
    const ok = await copyText(url)
    // Only claim success when a copy actually happened.
    setCopied(ok ? 'copied' : 'failed')
    window.setTimeout(() => setCopied('idle'), 2500)
  }

  const copyAsMarkdown = async () => {
    setMarkdown('busy')
    const ok = await copyMarkdown(markdownPath(url))
    setMarkdown(ok ? 'copied' : 'failed')
    window.setTimeout(() => setMarkdown('idle'), 2500)
  }

  // Two columns on a phone (five buttons in a flowing row end ragged), a row from 768px, the heading on its own line.
  const button =
    'inline-flex h-11 w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl md:w-auto border border-white/10 bg-white/4 px-4 text-sm font-semibold text-slate-200 transition-colors hover:border-cyan-400/40 hover:bg-white/[0.07] hover:text-cyan-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400'

  return (
    <section
      aria-label="Share this note"
      className="mt-14 grid grid-cols-2 items-center gap-3 border-t border-white/8 pt-8 md:flex md:flex-wrap"
    >
      <p className="col-span-2 text-sm font-bold uppercase tracking-widest text-slate-450 md:w-full">Share this note</p>
      <a href={xShareUrl(title, url)} target="_blank" rel="noopener noreferrer" className={button}>
        <FaXTwitter className="h-4 w-4" />
        Share on X
        <span className="sr-only"> (opens in a new tab)</span>
      </a>
      <a href={linkedInShareUrl(url)} target="_blank" rel="noopener noreferrer" className={button}>
        <FaLinkedinIn className="h-4 w-4" />
        LinkedIn
        <span className="sr-only"> (opens in a new tab)</span>
      </a>
      <a href={emailShareUrl(title, url)} className={button}>
        <FiMail className="h-4 w-4" />
        Email
      </a>
      <button type="button" onClick={copy} disabled={!hydrated} className={`${button} disabled:cursor-wait`}>
        {copied === 'copied' ? <FiCheck className="h-4 w-4 text-emerald-400" /> : <FiLink className="h-4 w-4" />}
        <span aria-live="polite">{copied === 'copied' ? 'Link copied' : copied === 'failed' ? "Couldn't copy" : 'Copy link'}</span>
      </button>
      <button
        type="button"
        onClick={copyAsMarkdown}
        disabled={!hydrated || markdown === 'busy'}
        className={`${button} col-span-2 md:col-span-1 disabled:cursor-wait`}
      >
        {markdown === 'copied' ? <FiCheck className="h-4 w-4 text-emerald-400" /> : <FiFileText className="h-4 w-4" />}
        <span aria-live="polite">
          {markdown === 'copied' ? 'Markdown copied' : markdown === 'failed' ? "Couldn't copy" : markdown === 'busy' ? 'Copying…' : 'Copy Markdown'}
        </span>
      </button>
    </section>
  )
}
