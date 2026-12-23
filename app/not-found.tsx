import type { Metadata } from 'next'
import NotFoundPiece from '@/components/kit-parts/NotFoundPiece'
import Navbar from '@/components/layout/Navbar'

export const metadata: Metadata = {
  title: 'Not found | n8builds',
  description: 'Nothing in the lab at this address.',
}

/** The kit's 404 (owner, 2026-12-22): the zero is missing and the dino is looking for it. */
export default function NotFound() {
  return (
    <div className="flex min-h-svh items-center justify-center bg-darkBlue">
      <Navbar />
      {/* The padding keeps it clear of the fixed navbar on a short screen. */}
      <main id="main-content" tabIndex={-1} className="flex w-full justify-center px-5 pt-24 pb-10 focus:outline-none">
        <NotFoundPiece heading="h1" />
      </main>
    </div>
  )
}
