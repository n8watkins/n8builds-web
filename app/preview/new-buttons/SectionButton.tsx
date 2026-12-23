import type { ComponentProps } from 'react'
import MainButton from '@/components/kit-parts/MainButton'
import type { ButtonPart } from '@/components/ui/buttonPart'

/** A section's way on to its own page ("See the full build log"): the main button's secondary kind. */
export default function SectionButton({ href, children, className }: ComponentProps<ButtonPart>) {
  return (
    <MainButton kind="secondary" href={href} className={className}>
      {String(children)}
    </MainButton>
  )
}
