import { FaWindows } from 'react-icons/fa6'
import { FiDownload } from 'react-icons/fi'
import type { PlatformDownload } from '@/lib/downloads'

/**
 * One compact "Download for Windows" button for Scribe (My dev setup's sharing
 * row), from n8builds.dev/download/scribe. Scribe is Windows only, so every
 * visitor gets the same button.
 */
export default function ScribeDownloadButton({
  download,
  className = '',
}: {
  download: PlatformDownload
  className?: string
}) {
  return (
    <a
      href={download.href}
      data-scribe-download="windows"
      title={download.facts}
      className={`inline-flex h-8 items-center justify-center gap-1.5 rounded-lg border border-transparent bg-linear-to-r from-blue-600 to-sky-700 px-3 text-[13px] font-semibold whitespace-nowrap text-white transition-colors hover:from-blue-700 hover:to-sky-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 ${className}`}
    >
      <FiDownload aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
      {/* On the tight phone page (`tight:`), the Windows mark alone; the words are read out. */}
      <span className="tight:sr-only">
        Download for <FaWindows aria-hidden="true" className="mr-0.5 inline-block h-3 w-3 align-[-1px]" />
        Windows
      </span>
      <FaWindows aria-hidden="true" className="hidden h-3 w-3 tight:inline-block" />
      <span className="sr-only"> (Scribe, {download.facts})</span>
    </a>
  )
}
