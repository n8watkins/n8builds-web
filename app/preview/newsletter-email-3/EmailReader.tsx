'use client'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { copyText } from '@/lib/copy-text'

type Mode = 'light' | 'dark' | 'inverted'
type View = { width: 'desktop' | 'phone'; mode: Mode; images: boolean }

export type ReaderProps = {
  /** The preview's own controls, above the shared ones. */
  top: ReactNode
  /** What those controls add to the address. */
  extra?: Record<string, string>
  post: string
  posts: { slug: string; label: string }[]
  subject: string
  previewText: string
  /** The whole email document, in light colors with its dark rules in a media query. */
  doc: string
  /** The Kit template to paste. */
  template: string
  /** What to call it in Kit: the cron finds it by this name. */
  templateName: string
  /** The email as plain text, when it has one. */
  text?: string
  initial: View
}

const BLANK = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='9'/%3E"

/** The dark rules follow the switch here, not the visitor's own system. */
function forView(doc: string, { mode, images }: View): string {
  let html = doc.replaceAll('@media (prefers-color-scheme: dark)', mode === 'dark' ? '@media all' : '@media not all')
  // Gmail ignores the email's dark colors and flips them itself; pictures stay as they are. Close to what its apps do, not exact.
  if (mode === 'inverted') html = html.replace('</head>', '<style>html { filter: invert(1) hue-rotate(180deg); background: #fff; } img { filter: invert(1) hue-rotate(180deg); }</style></head>')
  // Blocked: a picture without alt text is an empty space, one with it shows the words.
  if (!images) html = html.replace(/<img src="[^"]*" alt="([^"]*)"/g, (_, alt: string) => `<img src="${alt ? 'data:,' : BLANK}" alt="${alt}"`)
  return html
}

const query = (post: string, view: View, extra: Record<string, string>) => {
  const params = new URLSearchParams({ post, ...extra })
  if (view.width === 'phone') params.set('width', 'phone')
  if (view.mode !== 'light') params.set('mode', view.mode)
  if (!view.images) params.set('images', 'off')
  return `?${params}`
}

export function Choice<T extends string>({ name, value, options, onPick, className = '' }: { name: string; value: T; options: [T, string][]; onPick: (value: T) => void; className?: string }) {
  return (
    <div role="group" aria-label={name} className={`flex rounded-xl border border-white/10 bg-white/4 p-1 ${className}`}>
      {options.map(([key, text]) => (
        <button key={key} type="button" aria-pressed={value === key} onClick={() => onPick(key)} className={segment(value === key)}>
          {text}
        </button>
      ))}
    </div>
  )
}

const segment = (on: boolean) =>
  `flex h-9 flex-1 items-center justify-center whitespace-nowrap rounded-lg px-2.5 text-sm font-semibold transition-colors ${on ? 'bg-cyan-400/15 text-cyan-200' : 'text-slate-400 hover:text-slate-100'}`

const NONE: Record<string, string> = {}

/** A post's email in a mail app's reading pane, with the controls that change how it is seen. */
export default function EmailReader({ top, extra = NONE, post, posts, subject, previewText, doc, template, templateName, text, initial }: ReaderProps) {
  const router = useRouter()
  const [view, setView] = useState(initial)
  const change = (part: Partial<View>) => {
    const next = { ...view, ...part }
    setView(next)
    window.history.replaceState(null, '', query(post, next, extra))
  }
  const dark = view.mode !== 'light'

  return (
    <div className="mt-5">
      {top}
      <div className="mt-2.5 flex flex-wrap gap-2 sm:gap-2.5">
        <select
          aria-label="Post"
          value={post}
          onChange={(e) => router.push(query(e.target.value, view, extra), { scroll: false })}
          className="h-11 w-full min-w-0 rounded-xl border border-white/10 bg-[#0a1526] px-3 text-[16px] text-slate-100 focus:border-cyan-400/50 focus:outline-none sm:text-[15px]"
          data-email-picker
        >
          {posts.map((p) => (
            <option key={p.slug} value={p.slug}>
              {p.label}
            </option>
          ))}
        </select>
        {/* On a phone the email already has a phone's width. */}
        <Choice name="Width" value={view.width} options={[['desktop', 'Desktop'], ['phone', 'Phone']]} onPick={(width) => change({ width })} className="hidden sm:flex" />
        <Choice name="Colors" value={view.mode} options={[['light', 'Light'], ['dark', 'Dark'], ['inverted', 'Gmail dark']]} onPick={(mode) => change({ mode })} className="flex-1" />
        <div className="flex rounded-xl border border-white/10 bg-white/4 p-1">
          <button type="button" aria-pressed={view.images} onClick={() => change({ images: !view.images })} className={segment(view.images)}>
            Images
          </button>
        </div>
      </div>

      <div
        className={`-mx-5 mt-6 overflow-hidden ring-1 ring-white/15 sm:mx-auto sm:rounded-2xl ${view.width === 'phone' ? 'sm:w-[390px]' : 'sm:w-full'} ${dark ? 'bg-[#1b1d21]' : 'bg-white'}`}
        data-email-reader
      >
        <div className={`border-b px-6 py-4 ${dark ? 'border-white/10' : 'border-slate-200'}`}>
          <p className={`text-lg font-bold leading-snug ${dark ? 'text-slate-50' : 'text-slate-900'}`} data-email-subject>
            {subject}
          </p>
          <p className={`mt-1 text-sm leading-normal ${dark ? 'text-slate-400' : 'text-slate-600'}`} data-email-preview-text>
            {previewText}
          </p>
        </div>
        <EmailFrame doc={forView(doc, view)} title={`The email for "${subject}"`} />
      </div>

      <Details summary="The Kit template for this design">
        <p className="mb-2 leading-relaxed">
          In Kit, go to Send, then Email Templates, and make a new HTML template. Name it <strong className="text-slate-200">{templateName}</strong>, replace everything in it with
          this, and save. The site finds it by that name. Leave Kit&apos;s default template as it is.
        </p>
        <CopyButton text={template} />
        <pre className="max-h-96 overflow-auto whitespace-pre-wrap break-words rounded-xl border border-white/8 bg-[#0a1526] p-3 font-mono text-xs text-slate-300" tabIndex={0} data-email-template>
          {template}
        </pre>
      </Details>
      {text !== undefined && (
        <Details summary="The email as plain text">
          <pre className="max-h-96 overflow-auto whitespace-pre-wrap break-words rounded-xl border border-white/8 bg-[#0a1526] p-3 font-mono text-xs text-slate-300" tabIndex={0} data-email-text>
            {text}
          </pre>
        </Details>
      )}
    </div>
  )
}

function CopyButton({ text }: { text: string }) {
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle')
  const copy = async () => setState((await copyText(text)) ? 'copied' : 'failed')
  return (
    <button
      type="button"
      onClick={copy}
      className="mb-3 min-h-11 rounded-xl bg-cyan-400 px-5 text-sm font-bold text-slate-950 hover:bg-cyan-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
      data-copy-template
    >
      <span aria-live="polite">{state === 'copied' ? 'Copied' : state === 'failed' ? 'Copy failed: select the text below' : 'Copy the template'}</span>
    </button>
  )
}

const Details = ({ summary, children }: { summary: string; children: ReactNode }) => (
  <details className="mt-5 text-sm text-slate-400">
    <summary className="cursor-pointer font-semibold text-slate-300 hover:text-cyan-200">{summary}</summary>
    <div className="mt-3">{children}</div>
  </details>
)

/** The email in its own document, exactly as tall as it is. No scripts run inside; same origin only to measure it. */
function EmailFrame({ doc, title }: { doc: string; title: string }) {
  const frame = useRef<HTMLIFrameElement>(null)
  const [height, setHeight] = useState(1200)

  useEffect(() => {
    const el = frame.current
    if (!el) return
    let observer: ResizeObserver | null = null
    const watch = () => {
      const body = el.contentDocument?.body
      observer?.disconnect()
      if (!body) return
      // The body's own height, not the document's, which is never less than the frame's.
      const fit = () => {
        const h = Math.ceil(body.getBoundingClientRect().height)
        if (h > 0) setHeight(h)
      }
      observer = new ResizeObserver(fit)
      observer.observe(body)
    }
    el.addEventListener('load', watch)
    // The server-rendered frame has often loaded before this runs, so its load event is already gone.
    watch()
    return () => {
      el.removeEventListener('load', watch)
      observer?.disconnect()
    }
  }, [])

  return (
    <iframe
      ref={frame}
      title={title}
      srcDoc={doc}
      sandbox="allow-same-origin allow-popups allow-popups-to-escape-sandbox"
      style={{ height }}
      className="block w-full border-0"
      data-email-frame
    />
  )
}
