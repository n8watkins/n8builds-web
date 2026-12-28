import { KIT_NAME } from '@/components/kit-cover/cover'
import { pageMetadata } from '@/lib/seo'
import KitLibrary from './KitLibrary'

export const metadata = pageMetadata({
  title: `Components and motion | ${KIT_NAME}`,
  description: "n8builds.dev's own buttons, cards, waiting states and motion, running live. Adjust one, copy its link and read its code.",
  path: '/kit/components',
})

export const revalidate = 21600

export default function KitComponents() {
  return <KitLibrary />
}
