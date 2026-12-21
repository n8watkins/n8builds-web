'use client'
import { useCallback, useRef, useState } from 'react'

// The email in its own document, so the site's styles never touch it (and its HTML never touches
// the site). No scripts run inside it; same origin only so the frame can grow to the email's height.
export default function EmailFrame({ doc, title }: { doc: string; title: string }) {
  const frame = useRef<HTMLIFrameElement>(null)
  const [height, setHeight] = useState(900)
  const fit = useCallback(() => {
    const doc = frame.current?.contentDocument
    if (!doc?.body) return
    // The body's own height: the document's would be at least the frame's, so it could never shrink.
    const measure = () => setHeight(Math.ceil(doc.body.getBoundingClientRect().height))
    measure()
    // Images load after the document, and a narrower frame wraps more: measure again then.
    for (const img of Array.from(doc.images)) if (!img.complete) img.addEventListener('load', measure, { once: true })
    new ResizeObserver(measure).observe(doc.body)
  }, [])
  return (
    <iframe
      ref={frame}
      title={title}
      srcDoc={doc}
      sandbox="allow-same-origin allow-popups allow-popups-to-escape-sandbox"
      onLoad={fit}
      style={{ height }}
      className="block w-full border-0 bg-white"
      data-email-frame
    />
  )
}
