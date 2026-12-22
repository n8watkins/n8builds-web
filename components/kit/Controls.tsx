'use client'
import { useId } from 'react'
import { readValue, type Control, type Values } from '@/lib/kit/address'

/**
 * An example's variations: a row of named choices (native radios, so arrow keys move
 * between them) or a slider where a number matters. Each change shows at once on the stage.
 */
export default function Controls({ controls, values, onChange }: { controls: readonly Control[]; values: Values; onChange: (key: string, value: string) => void }) {
  return (
    <div className="flex flex-col">
      {controls.map((c) => (c.kind === 'choice' ? <Choice key={c.key} control={c} value={readValue(c, values[c.key])} onChange={onChange} /> : <Range key={c.key} control={c} value={readValue(c, values[c.key])} onChange={onChange} />))}
    </div>
  )
}

const row = 'border-b border-white/8 py-3 last:border-b-0'
const label = 'text-sm font-semibold text-slate-300'

function Choice({ control, value, onChange }: { control: Extract<Control, { kind: 'choice' }>; value: string; onChange: (key: string, value: string) => void }) {
  const name = useId()
  return (
    // Safari does not count an arrow key's move between radios as :focus-visible, so the group
    // remembers when it is worked from the keyboard and the focused choice keeps its ring.
    <fieldset
      className={`group/choice ${row}`}
      data-control={control.key}
      onKeyDown={(e) => e.currentTarget.setAttribute('data-keys', '')}
      onPointerDown={(e) => e.currentTarget.removeAttribute('data-keys')}
    >
      <legend className={`${label} float-left mb-2 w-full`}>{control.label}</legend>
      <div className="clear-left flex flex-wrap gap-1.5">
        {control.options.map((option) => (
          <label key={option} className="relative">
            <input
              type="radio"
              name={name}
              value={option}
              checked={option === value}
              onChange={() => onChange(control.key, option)}
              className="peer absolute inset-0 cursor-pointer opacity-0"
            />
            <span className="flex min-h-11 items-center rounded-full border border-white/12 bg-white/4 px-3.5 text-sm font-semibold whitespace-nowrap text-slate-300 transition-colors peer-checked:border-cyan-300/60 peer-checked:bg-cyan-400/10 peer-checked:text-cyan-100 peer-hover:text-white peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-cyan-300 group-data-keys/choice:peer-focus:outline-2 group-data-keys/choice:peer-focus:outline-offset-2 group-data-keys/choice:peer-focus:outline-cyan-300">
              {option}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

function Range({ control, value, onChange }: { control: Extract<Control, { kind: 'range' }>; value: string; onChange: (key: string, value: string) => void }) {
  const id = useId()
  const shown = `${value}${control.unit ? ` ${control.unit}` : ''}`
  return (
    <div className={row} data-control={control.key}>
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className={label}>
          {control.label}
        </label>
        <output htmlFor={id} className="font-mono text-sm text-cyan-200 tabular-nums">
          {shown}
        </output>
      </div>
      <input
        id={id}
        type="range"
        min={control.min}
        max={control.max}
        step={control.step}
        value={value}
        aria-valuetext={shown}
        onChange={(e) => onChange(control.key, e.currentTarget.value)}
        className="mt-1 block h-11 w-full cursor-pointer accent-cyan-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
      />
    </div>
  )
}
