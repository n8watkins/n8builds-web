import type { Metadata } from 'next'
import KitLibrary from '@/app/kit/components/KitLibrary'

// The public library (/kit/components) with the owner's Keep, Refine and Drop notes beside each example. The notes
// are kept in the browser they were written in, under this site's address, so ones from before the move are still there.
// Unlisted: no link leads here and search engines are told to skip it.
export const metadata: Metadata = {
  title: 'Components, with notes | n8builds',
  robots: { index: false, follow: false },
}

export const revalidate = 21600

export default function ComponentsWithNotes() {
  return <KitLibrary takesNotes />
}
