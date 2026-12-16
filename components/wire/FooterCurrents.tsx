'use client'
import { useRef, useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'
import { useDotField } from '@/components/wire/useDotField'

const never = () => () => {}

/** Quiet currents of dots along the foot of the site footer, which the root layout owns: so they are drawn into it. */
export default function FooterCurrents() {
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
  useDotField(box, canvas, { form: 'currents', speed: 0.4 })
  return (
    <div ref={box} aria-hidden="true" data-footer-currents="" className="footer-currents">
      <canvas ref={canvas} />
    </div>
  )
}
