import { Fragment } from 'react'
import HeroChainMeter from '@/components/sections/HeroChainMeter'

const STEPS = ['prompt', 'build', 'ship', 'repeat']
const WIRE = 'M98,0 L98,9 Q98,14 93,14 L7,14 Q2,14 2,9 L2,0'

/**
 * The hero's prompt -> build -> ship -> repeat chain: one light goes round each chip, then back along the wire under them.
 * Its styles and timing are `.n8-cnode` and `.n8-loop` in app/globals.css. The parent must be `position: relative`,
 * with the chips' text size and `--n8wire`, the wire's length until HeroChainMeter has measured it.
 */
export default function BuildLoop() {
  return (
    <>
      <HeroChainMeter />
      <div className="flex items-center gap-1 min-[360px]:gap-1.5">
        {STEPS.map((w, i, arr) => (
          <Fragment key={w}>
            <span
              className={`n8-cnode rounded-md border px-1.5 py-1 tracking-wide lowercase min-[360px]:px-2 sm:px-3 sm:py-1.5${
                i === 0 ? ' n8-first' : i < arr.length - 1 ? ' n8-split' : ''
              }`}
              style={{
                ['--n8delay' as string]: `${(i === 0 ? -0.53 : i * 1.8) - 8.2}s`,
                ['--n8start' as string]: i === 0 ? '153deg' : i === arr.length - 1 ? '172deg' : '0deg',
                ...(i === 0 ? { ['--n8k' as string]: 0.92, ['--n8tail' as string]: '21.5%', ['--n8mid' as string]: '23.5%' } : {}),
              }}
            >
              {w}
            </span>
            {i < arr.length - 1 && (
              <span className="n8-carrow" style={{ animationDelay: `${(i === 0 ? 0.43 : i * 1.8 + 0.88) - 8.2}s` }}>
                →
              </span>
            )}
          </Fragment>
        ))}
      </div>
      <svg className="n8-loop" viewBox="0 0 100 16" preserveAspectRatio="none" aria-hidden="true">
        <path className="n8-loop-base" d={WIRE} fill="none" strokeWidth="1.25" vectorEffect="non-scaling-stroke" />
        <path
          className="n8-loop-comet"
          d={WIRE}
          fill="none"
          strokeWidth="2"
          strokeLinecap="round"
          pathLength={100}
          strokeDasharray="16 999"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
    </>
  )
}
