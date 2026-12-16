'use client'
import { useRef, useState } from 'react'
import { FiArrowUpRight } from 'react-icons/fi'
import BuildLoop from '@/components/dots/BuildLoop'
import DotIcon from '@/components/dots/DotIcon'
import { useDotField } from '@/components/dots/useDotField'
import { dotIcons, type DotIconName } from '@/data/dotIcons'
import type { FieldForm } from '@/lib/manaburn/field.mjs'

const CODE = 'https://github.com/n8watkins/n8builds-web/blob/main/components/dots'
const PATTERNS = ['currents', 'bloom', 'cinders', 'caustics', 'flock'] as const satisfies readonly FieldForm[]

function Part({ title, text, file, className = '', children }: { title: string; text: string; file: string; className?: string; children: React.ReactNode }) {
  return (
    <article className={`flex flex-col gap-4 rounded-2xl border border-white/10 bg-[#07101f] p-4 sm:p-5 ${className}`}>
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="text-lg font-bold text-slate-50">{title}</h3>
          <p className="mt-1 text-sm text-slate-300">{text}</p>
        </div>
        <a
          href={`${CODE}/${file}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-lg text-sm font-semibold text-cyan-300 hover:text-cyan-100"
        >
          Code
          <FiArrowUpRight aria-hidden="true" className="size-4" />
          <span className="sr-only"> for {title} (opens in a new tab)</span>
        </a>
      </div>
      {children}
    </article>
  )
}

function MovingDots() {
  const box = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const [pattern, setPattern] = useState<(typeof PATTERNS)[number]>('currents')
  const { show } = useDotField(box, canvas, { form: 'currents' })
  return (
    <>
      <div ref={box} data-parts-field="" className="dots-stage">
        <canvas ref={canvas} aria-hidden="true" />
      </div>
      <div role="group" aria-label="Pattern" className="flex flex-wrap gap-2">
        {PATTERNS.map((p) => (
          <button
            key={p}
            type="button"
            aria-pressed={p === pattern}
            onClick={(e) => {
              setPattern(p)
              show(p, e.currentTarget)
            }}
            className="min-h-10 cursor-pointer rounded-lg border border-white/12 px-3 text-sm font-semibold text-slate-300 capitalize hover:text-white aria-pressed:border-cyan-300 aria-pressed:bg-cyan-300 aria-pressed:text-[#04121f]"
          >
            {p}
          </button>
        ))}
      </div>
    </>
  )
}

function IconSheet() {
  const [said, setSaid] = useState('Tap one to copy its SVG.')
  const copy = async (name: DotIconName, button: HTMLElement) => {
    const svg = button.querySelector('svg')?.cloneNode(true) as SVGElement
    svg.removeAttribute('class')
    svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
    svg.querySelectorAll('g').forEach((g) => g.removeAttribute('style'))
    try {
      await navigator.clipboard.writeText(svg.outerHTML)
      setSaid(`Copied ${name}.`)
    } catch {
      setSaid("Couldn't copy. Your browser blocked the clipboard.")
    }
  }
  return (
    <>
      <div className="grid grid-cols-6 gap-1.5 sm:gap-2">
        {(Object.keys(dotIcons) as DotIconName[])
          .filter((n) => n !== 'x')
          .map((name) => (
            <button
              key={name}
              type="button"
              aria-label={`Copy the ${name} icon`}
              onClick={(e) => void copy(name, e.currentTarget)}
              className="grid aspect-square cursor-pointer place-items-center rounded-lg bg-[#0a1a33] text-cyan-200 hover:text-white"
            >
              <DotIcon name={name} className="w-[62%]" />
            </button>
          ))}
      </div>
      <p role="status" className="text-sm text-slate-400">
        {said}
      </p>
    </>
  )
}

/** The dots look's own components, working, each with its code (the band before the contact form on /preview/dots). */
export default function Parts() {
  return (
    <section aria-labelledby="parts" className="py-10">
      <h2 id="parts" className="text-center text-4xl font-bold tracking-tight text-slate-50 sm:text-5xl">
        Take the parts
      </h2>
      <p className="mx-auto mt-4 mb-8 max-w-[560px] text-center text-balance text-[#9cadc5] sm:text-lg">
        The pieces this page is made of. They&apos;re open source, so use them in yours.
      </p>
      <div className="grid gap-4 lg:grid-cols-2">
        <Part title="Build loop" text="How I work, as a component. Tap a step to jump to it." file="BuildLoop.tsx" className="lg:col-span-2">
          <div className="mx-auto w-full max-w-2xl py-2">
            <BuildLoop />
          </div>
        </Part>
        <Part title="Moving dots" text="Move over it, or tap it. Dot engine by Misty Step." file="useDotField.ts">
          <MovingDots />
        </Part>
        <Part title="Dot icons" text="Printed from Phosphor's icons, on a 20 by 20 grid." file="DotIcon.tsx">
          <IconSheet />
        </Part>
      </div>
    </section>
  )
}
