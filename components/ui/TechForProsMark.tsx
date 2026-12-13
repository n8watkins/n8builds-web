import Image from 'next/image'
import { TECH_FOR_PROS } from '@/lib/techForPros'

/**
 * Tech for Pros' own icon (owner, 2026-12-12): the man at a laptop with a cyan
 * arrow, on its blue background (public/brands/techforpros.webp, made by
 * scripts/gen-techforpros-icon.mjs). The corners are rounded here, in CSS, not
 * baked into the image. A tighter crop on the head and arrow was tried for the
 * 18-20px slots (navbar, footer) and read worse (the blue washed out), so
 * every slot uses the full square.
 * `className` sizes it (h-7 w-7, say). Decorative: the link or heading beside
 * it names it.
 */
export default function TechForProsMark({ className = 'h-7 w-7', sizes = '28px' }: { className?: string; sizes?: string }) {
  return (
    <Image
      src={TECH_FOR_PROS.icon}
      alt=""
      aria-hidden="true"
      width={256}
      height={256}
      // Resized to its slot: the 256px source is 12 KB, and in the navbar it is
      // fetched on every page's first paint for a 20px mark (2026-12-13).
      sizes={sizes}
      className={`shrink-0 rounded-md ${className}`}
    />
  )
}
