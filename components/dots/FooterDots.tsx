'use client'
import { useRef, useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'
import { useDotField } from '@/components/dots/useDotField'

const never = () => () => {}

/** Currents of dots along the foot of the site footer, which the root layout owns: so it is drawn into it. */
export default function FooterDots() {
  const footer = useSyncExternalStore(
    never,
    () => document.querySelector('[data-site-footer]'),
    () => null,
  )
  return footer ? createPortal(<Currents />, footer) : null
}

function Currents() {
  const box = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  useDotField(box, canvas, { form: 'currents', speed: 0.5 })
  return (
    <div ref={box} aria-hidden="true" data-footer-field="" className="dots-strip">
      <canvas ref={canvas} />
    </div>
  )
}
