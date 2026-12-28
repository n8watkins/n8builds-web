import KitCover from '@/components/kit-cover/KitCover'
import { KIT_LINE, KIT_NAME } from '@/components/kit-cover/cover'
import { pageMetadata } from '@/lib/seo'

// The component library's front door in the form of Manaburn's cover (owner, 2026-12-21; public since 2026-12-27).
export const metadata = pageMetadata({
  title: `${KIT_NAME} | n8builds`,
  description: `${KIT_LINE} Try each one live, adjust it and read its code.`,
  shareDescription: KIT_LINE,
  path: '/kit',
})

export default function KitCoverPage() {
  return (
    <>
      {/* One screen: the room the site always keeps for a scrollbar would be a bare strip beside the picture. */}
      <style>{'html{scrollbar-gutter:auto}body{overflow-y:auto}'}</style>
      <KitCover />
    </>
  )
}
