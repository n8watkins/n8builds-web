import Image from 'next/image'
import { TECH_FOR_PROS } from '@/lib/techForPros'

/**
 * Tech for Pros' icon, the live site's own (https://techforpros.com/icon.svg,
 * copied to public/brands/techforpros.svg on 2026-12-12): a blue rounded tile
 * with "TP", so it needs no tile of its own (the old worker-and-gear icon had
 * navy outlines that vanished on the site's navy and sat on a light tile).
 * `className` sizes it (h-7 w-7, say). Decorative: the link or heading beside
 * it names it.
 */
export default function TechForProsMark({ className = 'h-7 w-7', sizes = '28px' }: { className?: string; sizes?: string }) {
  return (
    <Image
      src={TECH_FOR_PROS.icon}
      alt=""
      aria-hidden="true"
      width={64}
      height={64}
      sizes={sizes}
      unoptimized
      className={`shrink-0 ${className}`}
    />
  )
}
