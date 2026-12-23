'use client'
import { Fragment, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { LuBackpack, LuNotebookPen, LuUsers } from 'react-icons/lu'
import Library from '@/components/kit/Library'
import type { KitExample, StageProps } from '@/components/kit/types'
import BubblingFlask from '@/components/ui/BubblingFlask'
import BuildLoop from '@/components/ui/BuildLoop'
import FadeIn from '@/components/ui/FadeIn'
import { HammerIcon, PotIcon, PuzzleIcon, ScrollIcon, StarIcon } from '@/components/ui/PartIcons'
import Reveal from '@/components/ui/Reveal'
import SectionMark from '@/components/ui/SectionMark'
import HeadingWires from '@/components/wire/HeadingWires'
import LitButton from '@/components/wire/LitButton'
import LiveDots from '@/components/wire/LiveDots'
import PlayTabs, { type PlayTab } from '@/components/wire/PlayTabs'
import ToolCardLights from '@/components/wire/ToolCardLights'
import { KIT_NAME } from '@/components/kit-cover/cover'
import type { CreatureName } from '@/components/wire/creatures'
import { EXAMPLES, type Example } from './catalog'
import { BlockProgressStage, EmptyResultStage, MainButtonStage, NotFoundStage, PressStage, RecoveryStage, SendingStage } from './waits'

/*
 * The stages: each runs the component the site itself uses, imported from its own file,
 * never a copy. Replay (`run`) starts its motion over with the current variations.
 */

/** Lifts it as a press would, then lets it settle. Its link is off here, so a tap does not leave the library. */
function LitStage({ values, run }: StageProps) {
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const link = box.current?.querySelector('[data-lit-button]')
    if (!run || !link) return
    link.setAttribute('data-held', '')
    const t = setTimeout(() => link.removeAttribute('data-held'), 900)
    return () => {
      clearTimeout(t)
      link.removeAttribute('data-held')
    }
  }, [run])
  const notes = values.label === 'Notes'
  return (
    <div ref={box} style={{ '--lit-lift': `${values.lift}px` } as CSSProperties} onClickCapture={(e) => (e.target as Element).closest('a') && e.preventDefault()}>
      <LitButton href={notes ? '/blog' : '/builds'}>{notes ? 'Read all notes' : 'See the full build log'}</LitButton>
    </div>
  )
}

const TABS: PlayTab[] = [
  { id: 'pool', name: 'Pool', label: 'Pool', kind: 'pool' },
  { id: 'hvac', name: 'HVAC', label: 'HVAC', kind: 'hvac' },
  { id: 'landscaping', name: 'Landscaping', label: 'Landscaping', kind: 'landscaping' },
  { id: 'roofing', name: 'Roofing', label: 'Roofing', kind: 'roofing' },
]
const SPRINGS: Record<string, CSSProperties> = {
  Tight: { '--play-spring': 'linear(0, 0.72 18%, 0.97 38%, 1.006 62%, 1)', '--play-spring-time': '300ms' } as CSSProperties,
  Loose: { '--play-spring': 'linear(0, 0.45 12%, 0.98 28%, 1.13 42%, 1.03 56%, 0.95 69%, 1.01 84%, 1)', '--play-spring-time': '860ms' } as CSSProperties,
}

/** Replay springs the frame in again from the tab before the picked one, and its icon plays. */
function TabsStage({ values, run, set }: StageProps) {
  const picked = Math.max(0, TABS.findIndex((t) => t.name === values.tab))
  const [landed, setLanded] = useState(0)
  useEffect(() => {
    if (!run) return
    let b = 0
    const a = requestAnimationFrame(() => (b = requestAnimationFrame(() => setLanded(run))))
    return () => {
      cancelAnimationFrame(a)
      cancelAnimationFrame(b)
    }
  }, [run])
  const index = landed === run ? picked : (picked + TABS.length - 1) % TABS.length
  return (
    <div style={SPRINGS[values.spring]}>
      <PlayTabs key={run} tabs={TABS} index={index} onPick={(i) => set('tab', TABS[i].name)} className="grid grid-cols-2 gap-2 @[28rem]:flex" />
    </div>
  )
}

/** The light goes round as it shows and on each Replay, the way it does on a phone as the card is scrolled to. */
function ToolStage({ values, run, slots }: StageProps) {
  const box = useRef<HTMLDivElement>(null)
  const tool = values.tool
  useEffect(() => {
    const card = box.current?.querySelector<HTMLElement>('article[data-tool-card]')
    if (!card) return
    // A frame later, once ToolCardLights (mounted with the card) has settled in.
    const frame = requestAnimationFrame(() => {
      card.removeAttribute('data-lit')
      void card.offsetWidth
      card.setAttribute('data-lit', '')
    })
    const settle = (e: AnimationEvent) => e.animationName === 'card-light' && !card.parentElement?.matches(':hover') && card.removeAttribute('data-lit')
    card.addEventListener('animationend', settle)
    return () => {
      cancelAnimationFrame(frame)
      card.removeEventListener('animationend', settle)
    }
  }, [tool, run])
  return (
    <div ref={box} className="w-full max-w-md">
      <Fragment key={`${tool}-${run}`}>
        <ul>
          <li>{slots[`tool:${tool}`]}</li>
        </ul>
        <ToolCardLights />
      </Fragment>
    </div>
  )
}

const SECTION: Record<string, { icon: ReactNode; title: ReactNode; line: string }> = {
  'The Lab': { icon: <BubblingFlask />, title: 'The Lab', line: 'Public on GitHub and MIT-licensed. Star, fork or open an issue.' },
  Notions: { icon: <LuNotebookPen aria-hidden="true" />, title: <>N8&apos;s Notions</>, line: 'Notes, essays, and lessons from building in public.' },
  People: { icon: <LuUsers aria-hidden="true" />, title: 'People I follow', line: 'What each of them is working on in public.' },
  Loadout: { icon: <LuBackpack aria-hidden="true" />, title: 'My Loadout', line: 'The AI kit and stack I build with, the tools I built for myself, and the setup it all runs on.' },
}

function HeadingStage({ values, run }: StageProps) {
  const s = SECTION[values.section] ?? SECTION['The Lab']
  return (
    <div key={`${values.section}-${run}`} className="[&>div]:mb-0">
      <SectionMark icon={s.icon} title={s.title}>
        {values.line === 'Hidden' ? undefined : s.line}
      </SectionMark>
      <HeadingWires />
    </div>
  )
}

function FlowStage({ values, run, slots }: StageProps) {
  const flow = values.flow === 'Clipboard' ? 'clipboard-loan' : 'phrases'
  return (
    <div key={`${flow}-${run}`} className="w-full">
      {slots[`flow:${flow}`]}
    </div>
  )
}

const RATE: Record<string, number> = { Standard: 1, Slow: 0.5, Fast: 2 }

/** The hero's loop as it runs there, at the speed picked (the same animations, sped up or slowed down). */
function BuildLoopStage({ values, run }: StageProps) {
  const box = useRef<HTMLDivElement>(null)
  const rate = RATE[values.speed] ?? 1
  useEffect(() => {
    for (const a of box.current?.getAnimations({ subtree: true }) ?? []) a.playbackRate = rate
  }, [rate, run])
  return (
    <div
      key={run}
      ref={box}
      className="relative w-fit font-mono text-[0.66rem] select-none [--n8wire:280px] min-[360px]:text-[0.74rem] sm:text-[0.9rem] sm:[--n8wire:335px]"
    >
      <BuildLoop />
    </div>
  )
}

const WHO: Record<string, CreatureName> = { Dino: 'dino', Logo: 'logo', Light: 'light' }
const CURRENTS: Record<string, number> = { Standard: 0.5, Calm: 0.25, Quick: 1 }

function DotsStage({ values, run, set }: StageProps) {
  return (
    <div className="min-w-0 pt-6">
      <LiveDots
        key={run}
        who={WHO[values.who] ?? 'dino'}
        speed={CURRENTS[values.currents] ?? 0.5}
        onPick={(who) => set('who', Object.keys(WHO).find((k) => WHO[k] === who) ?? 'Dino')}
      />
    </div>
  )
}

const ICON_PARTS: Record<string, { Icon: (p: { className?: string }) => ReactNode; part: string }> = {
  Flask: { Icon: BubblingFlask, part: 'The Lab' },
  Scroll: { Icon: ScrollIcon, part: 'Build log' },
  Star: { Icon: StarIcon, part: 'Featured' },
  Puzzle: { Icon: PuzzleIcon, part: 'Extensions' },
  Pot: { Icon: PotIcon, part: "What's cookin'" },
  Hammer: { Icon: HammerIcon, part: 'Tools' },
}

/** Each icon plays once as it shows (the site starts it with data-seen as it scrolls into view), and again on Replay. */
function IconsStage({ values, run }: StageProps) {
  const box = useRef<HTMLDivElement>(null)
  const { Icon, part } = ICON_PARTS[values.icon] ?? ICON_PARTS.Flask
  useEffect(() => {
    const icon = box.current?.querySelector('.part-icon')
    if (!icon) return
    icon.removeAttribute('data-seen')
    void (icon as SVGElement).getBoundingClientRect()
    icon.setAttribute('data-seen', '')
  }, [values.icon, run])
  return (
    <div ref={box} key={`${values.icon}-${run}`} className="flex flex-col items-center gap-4">
      <span className="text-cyan-300" style={{ width: `${values.size}px`, height: `${values.size}px` }}>
        <Icon className="h-full w-full" />
      </span>
      <span className="text-sm text-slate-400">{part}</span>
    </div>
  )
}

const BLOCKS = [
  { name: 'The Lab', line: 'Featured builds, Chrome extensions, and what is cooking.' },
  { name: "N8's Notions", line: 'Notes, essays, and lessons from building in public.' },
  { name: 'My Loadout', line: 'The AI kit and stack I build with.' },
]

function FadeStage({ values, run }: StageProps) {
  const gap = Number(values.stagger) || 0
  const onLoad = values.when === 'On load'
  return (
    <ul key={`${values.when}-${values.stagger}-${run}`} className="grid w-full max-w-sm gap-2.5">
      {BLOCKS.map((b, i) => {
        const body = (
          <div className="rounded-xl border border-white/8 bg-white/[0.03] px-4 py-3">
            <p className="font-semibold text-slate-100">{b.name}</p>
            <p className="mt-0.5 text-sm text-[#9cadc5]">{b.line}</p>
          </div>
        )
        return <li key={b.name}>{onLoad ? <FadeIn delay={i * gap}>{body}</FadeIn> : <Reveal delay={i * gap}>{body}</Reveal>}</li>
      })}
    </ul>
  )
}

const STAGES: Record<string, Pick<KitExample, 'Stage' | 'flush' | 'wide'>> = {
  'lit-button': { Stage: LitStage },
  tabs: { Stage: TabsStage },
  'tool-card': { Stage: ToolStage },
  'section-heading': { Stage: HeadingStage },
  'flow-diagram': { Stage: FlowStage, wide: true },
  'build-loop': { Stage: BuildLoopStage },
  'live-dots': { Stage: DotsStage, flush: true },
  'working-icons': { Stage: IconsStage },
  'fade-up': { Stage: FadeStage },
  'main-button': { Stage: MainButtonStage },
  'empty-result': { Stage: EmptyResultStage },
  'not-found': { Stage: NotFoundStage },
  press: { Stage: PressStage },
  sending: { Stage: SendingStage },
  recovery: { Stage: RecoveryStage },
  'block-progress': { Stage: BlockProgressStage },
}

const KIT: KitExample[] = EXAMPLES.map((e: Example) => ({ ...e, ...STAGES[e.id] }))

export default function ComponentsLibrary({ slots, codeBase }: { slots: Record<string, ReactNode>; codeBase: string }) {
  return <Library name={KIT_NAME} home="/preview/kit" examples={KIT} slots={slots} codeBase={codeBase} />
}
