import Navbar from '@/components/layout/Navbar'
import Loadout from '@/components/sections/Loadout'
import { pageMetadata } from '@/lib/seo'

export const metadata = pageMetadata({
  title: 'My Loadout | n8builds',
  description:
    'How I work with AI, the stacks I build with, the desktop apps and dev tools I built, then my dev setup (Windows 11, WSL2, Claude Code and Codex), the tools I use, and the rig and desk.',
  shareDescription: 'The AI I work with, the apps and tools I built, and my dev setup.',
  path: '/loadout',
})

export default function LoadoutPage() {
  return (
    <>
      <Navbar />
      <Loadout />
    </>
  )
}
