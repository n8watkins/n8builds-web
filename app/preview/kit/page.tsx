import type { Metadata } from 'next'
import KitCover from '@/components/kit-cover/KitCover'
import { KIT_LINE, KIT_NAME } from '@/components/kit-cover/cover'

// The component library's front door in the form of Manaburn's cover, as a preview (owner, 2026-12-21).
export const metadata: Metadata = {
  title: `${KIT_NAME} | n8builds`,
  description: KIT_LINE,
}

export default function KitCoverPage() {
  return (
    <>
      {/* One screen: the room the site always keeps for a scrollbar would be a bare strip beside the picture. */}
      <style>{'html{scrollbar-gutter:auto}body{overflow-y:auto}'}</style>
      <KitCover />
    </>
  )
}
