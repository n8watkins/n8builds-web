import type { Metadata } from 'next'
import Link from 'next/link'
import { FiArrowLeft } from 'react-icons/fi'
import { KIT_NAME, REPO } from '@/components/kit-cover/cover'

export const metadata: Metadata = {
  title: `Terms | ${KIT_NAME}`,
  description: `What you can do with the code in the ${KIT_NAME}.`,
}

const ring = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300'
const link = `rounded-sm text-cyan-300 underline underline-offset-2 transition-colors hover:text-cyan-200 ${ring}`
const heading = 'text-xl font-bold tracking-tight text-slate-50'

function Outside({ href, children }: { href: string; children: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={link}>
      {children}
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  )
}

// What it says comes from the repo's LICENSE (MIT) and lib/manaburn/LICENSE (MIT, Misty Step).
export default function KitTerms() {
  return (
    <div className="min-h-svh bg-darkBlue text-slate-300">
      <header className="px-3 pt-2 sm:px-5 sm:pt-4">
        <Link
          href="/preview/kit"
          className={`inline-flex min-h-11 items-center gap-2 rounded-lg px-2 text-sm transition-colors duration-200 hover:bg-white/5 hover:text-slate-100 sm:px-3 ${ring}`}
        >
          <FiArrowLeft aria-hidden="true" className="h-4 w-4" />
          {KIT_NAME}
        </Link>
      </header>
      <main id="main-content" tabIndex={-1} className="mx-auto max-w-2xl px-5 pt-10 pb-20 leading-relaxed focus:outline-none sm:px-8 sm:pt-16">
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-50 sm:text-4xl">Terms</h1>
        <p className="mt-2 text-sm text-slate-450">Last updated: December 21, 2026</p>
        <div className="mt-10 space-y-8">
          <section className="space-y-2">
            <h2 className={heading}>Using the code</h2>
            <p>
              The code is open source under the <Outside href={`${REPO}/blob/main/LICENSE`}>MIT License</Outside>. You can use it, change it and
              share it, in paid work too. Keep the copyright and license notice with every copy or large part of it.
            </p>
          </section>
          <section className="space-y-2">
            <h2 className={heading}>No warranty</h2>
            <p>The code is provided as is, without a warranty of any kind, and its authors are not liable for problems that come from using it.</p>
          </section>
          <section className="space-y-2">
            <h2 className={heading}>Other people&rsquo;s work</h2>
            <p>
              Work by other people keeps its own license. The moving dots are drawn by the dot field from{' '}
              <Outside href="https://manaburn.mistystep.io/">Manaburn</Outside> by Misty Step, under{' '}
              <Outside href={`${REPO}/blob/main/lib/manaburn/LICENSE`}>its own MIT License</Outside>.
            </p>
          </section>
          <section className="space-y-2">
            <h2 className={heading}>Questions</h2>
            <p>
              Send a message through the{' '}
              <Link href="/#contact" className={link}>
                contact form
              </Link>
              .
            </p>
          </section>
        </div>
      </main>
    </div>
  )
}
